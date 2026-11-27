import { FIELD_LIMITS, FavoriteSong } from '../types/gym';

export type MusicSearchMode = 'all' | 'song' | 'artist';

export interface MusicSearchResponse {
  tracks: FavoriteSong[];
  provider: 'spotify' | 'itunes';
  error?: string;
}

const previewUrlCache = new Map<string, string | null>();

function cleanStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function cleanHttpsUrl(val: unknown, maxLen: number): string | undefined {
  const cleaned = cleanStr(val, maxLen);
  return cleaned.startsWith('https://') ? cleaned : undefined;
}

export function parseItunesResults(payload: unknown): FavoriteSong[] {
  if (!payload || typeof payload !== 'object') return [];
  const results = (payload as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];

  const seen = new Set<string>();
  const tracks: FavoriteSong[] = [];

  for (const item of results) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const title = cleanStr(raw.trackName, FIELD_LIMITS.MAX_SONG_TITLE_LEN);
    const artist = cleanStr(raw.artistName, FIELD_LIMITS.MAX_SONG_ARTIST_LEN);
    if (!title || !artist) continue;

    const dedupeKey = `${title.toLowerCase()}|${artist.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const artworkUrl =
      cleanHttpsUrl(raw.artworkUrl100, FIELD_LIMITS.MAX_SONG_ARTWORK_LEN) ??
      cleanHttpsUrl(raw.artworkUrl60, FIELD_LIMITS.MAX_SONG_ARTWORK_LEN);
    const previewUrl = cleanHttpsUrl(raw.previewUrl, FIELD_LIMITS.MAX_SONG_PREVIEW_LEN);

    tracks.push({
      title,
      artist,
      artworkUrl,
      previewUrl,
      source: 'itunes',
    });
  }

  return tracks.slice(0, 8);
}

export function parseSpotifyTracks(payload: unknown): FavoriteSong[] {
  if (!payload || typeof payload !== 'object') return [];
  const items = (payload as { tracks?: { items?: unknown } }).tracks?.items;
  if (!Array.isArray(items)) return [];

  const seen = new Set<string>();
  const tracks: FavoriteSong[] = [];

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const title = cleanStr(raw.name, FIELD_LIMITS.MAX_SONG_TITLE_LEN);
    const artistsArr = Array.isArray(raw.artists) ? raw.artists : [];
    const artistNames = artistsArr
      .map((a) => (a && typeof a === 'object' ? cleanStr((a as Record<string, unknown>).name, 40) : ''))
      .filter(Boolean)
      .join(', ')
      .slice(0, FIELD_LIMITS.MAX_SONG_ARTIST_LEN);

    if (!title || !artistNames) continue;

    const dedupeKey = `${title.toLowerCase()}|${artistNames.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const images = (raw.album as { images?: Array<{ url?: string }> } | undefined)?.images;
    const artworkUrl = cleanHttpsUrl(
      images?.[images.length - 1]?.url ?? images?.[0]?.url,
      FIELD_LIMITS.MAX_SONG_ARTWORK_LEN,
    );
    const previewUrl = cleanHttpsUrl(raw.preview_url, FIELD_LIMITS.MAX_SONG_PREVIEW_LEN);

    tracks.push({
      title,
      artist: artistNames,
      artworkUrl,
      previewUrl,
      source: 'spotify',
    });
  }

  return tracks.slice(0, 8);
}

export async function searchSongsOnline(
  query: string,
  mode: MusicSearchMode,
  signal?: AbortSignal,
): Promise<MusicSearchResponse> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { tracks: [], provider: 'itunes' };
  }

  const spotifyToken =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SPOTIFY_ACCESS_TOKEN
      : undefined;

  if (spotifyToken) {
    try {
      const qPrefix =
        mode === 'song' ? `track:${trimmed}` : mode === 'artist' ? `artist:${trimmed}` : trimmed;
      const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(qPrefix)}&type=track&limit=8`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${spotifyToken}` },
        signal,
      });
      if (res.ok) {
        const data = await res.json();
        return { tracks: parseSpotifyTracks(data), provider: 'spotify' };
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { tracks: [], provider: 'spotify' };
      }
      // Fall through cleanly to public external music API
    }
  }

  try {
    const params = new URLSearchParams({
      term: trimmed,
      media: 'music',
      entity: 'song',
      limit: '10',
    });
    if (mode === 'song') {
      params.set('attribute', 'songTerm');
    } else if (mode === 'artist') {
      params.set('attribute', 'artistTerm');
    }
    const res = await fetch(`https://itunes.apple.com/search?${params.toString()}`, { signal });
    if (!res.ok) {
      return { tracks: [], provider: 'itunes', error: 'Búsqueda no disponible' };
    }
    const data = await res.json();
    return { tracks: parseItunesResults(data), provider: 'itunes' };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return { tracks: [], provider: 'itunes' };
    }
    return { tracks: [], provider: 'itunes', error: 'Sin conexión' };
  }
}

export function pickBestPreviewTrack(
  tracks: FavoriteSong[],
  targetTitle: string,
  targetArtist: string,
): FavoriteSong | null {
  const withPreview = tracks.filter((t) => Boolean(t.previewUrl));
  if (withPreview.length === 0) return null;

  const titleNorm = targetTitle.trim().toLowerCase();
  const artistNorm = targetArtist.trim().toLowerCase();

  const exact = withPreview.find(
    (t) =>
      t.title.toLowerCase().includes(titleNorm) &&
      (!artistNorm || t.artist.toLowerCase().includes(artistNorm)),
  );
  return exact ?? withPreview[0];
}

export async function findSongPreviewUrl(
  song: { title: string; artist: string; previewUrl?: string },
  signal?: AbortSignal,
): Promise<string | null> {
  if (song.previewUrl && song.previewUrl.startsWith('https://')) {
    return song.previewUrl;
  }

  const title = song.title.trim();
  const artist = song.artist.trim();
  if (!title) return null;

  const cacheKey = `${title.toLowerCase()}|${artist.toLowerCase()}`;
  if (previewUrlCache.has(cacheKey)) {
    return previewUrlCache.get(cacheKey) ?? null;
  }

  const term = artist ? `${title} ${artist}` : title;
  const res = await searchSongsOnline(term, 'all', signal);
  if (signal?.aborted) return null;

  const match = pickBestPreviewTrack(res.tracks, title, artist);
  const foundUrl = match?.previewUrl ?? null;
  if (!res.error) {
    previewUrlCache.set(cacheKey, foundUrl);
  }
  return foundUrl;
}
