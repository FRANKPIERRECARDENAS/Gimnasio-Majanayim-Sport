import { useEffect, useState } from 'react';
import { Check, Disc3, Music, PenLine, Search, X } from 'lucide-react';
import { FIELD_LIMITS, FavoriteSong } from '../types/gym';
import { MusicSearchMode, searchSongsOnline } from '../services/musicSearch';
import { sanitizeText } from '../utils/gymLogic';
import { BrandCrest, BrandLoader } from './BrandCrest';

interface MusicPickerProps {
  value: FavoriteSong | null | undefined;
  onChange: (song: FavoriteSong | null) => void;
}

export function MusicPicker({ value, onChange }: MusicPickerProps) {
  const [mode, setMode] = useState<MusicSearchMode>('song');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FavoriteSong[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualArtist, setManualArtist] = useState('');

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setSearchError('');
      setHasSearched(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setSearchError('');
      const res = await searchSongsOnline(trimmed, mode, controller.signal);
      if (controller.signal.aborted) return;
      setLoading(false);
      setHasSearched(true);
      if (res.error) {
        setSearchError(res.error);
        setResults([]);
      } else {
        setResults(res.tracks);
      }
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, mode]);

  const handleSelectTrack = (track: FavoriteSong) => {
    onChange(track);
    setQuery('');
    setResults([]);
    setHasSearched(false);
    setManualOpen(false);
  };

  const handleSaveManual = () => {
    const title = sanitizeText(manualTitle, FIELD_LIMITS.MAX_SONG_TITLE_LEN);
    const artist = sanitizeText(manualArtist, FIELD_LIMITS.MAX_SONG_ARTIST_LEN);
    if (!title || !artist) return;
    onChange({ title, artist, source: 'manual' });
    setManualTitle('');
    setManualArtist('');
    setManualOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-white block">Canción favorita</span>
        <button
          type="button"
          onClick={() => setManualOpen((v) => !v)}
          className="text-xs font-semibold text-[#FFD700] hover:text-yellow-300 flex items-center gap-1 cursor-pointer min-h-[32px]"
        >
          <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{manualOpen ? 'Usar buscador' : 'Registrar manual'}</span>
        </button>
      </div>

      {/* Selected Song Card */}
      {value && value.title && (
        <div className="bg-[#121212] border border-[#FFD700]/40 rounded-xl p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {value.artworkUrl ? (
              <img
                src={value.artworkUrl}
                alt={value.title}
                className="w-10 h-10 rounded-lg object-cover shrink-0 bg-black"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-black border border-white/10 flex items-center justify-center shrink-0">
                <Music className="w-4 h-4 text-[#FFD700]" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{value.title}</p>
              <p className="text-xs text-[#B3B3B3] truncate">{value.artist}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Quitar canción"
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#1C1C1E] hover:bg-[#262629] flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {manualOpen ? (
        <div className="bg-[#121212] border border-white/10 rounded-xl p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="manual-song-title" className="sr-only">
                Título de la canción
              </label>
              <input
                id="manual-song-title"
                type="text"
                maxLength={FIELD_LIMITS.MAX_SONG_TITLE_LEN}
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Título de canción"
                className="w-full min-h-[42px] bg-black border border-white/15 focus:border-[#FF0000] rounded-xl px-3 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label htmlFor="manual-song-artist" className="sr-only">
                Artista
              </label>
              <input
                id="manual-song-artist"
                type="text"
                maxLength={FIELD_LIMITS.MAX_SONG_ARTIST_LEN}
                value={manualArtist}
                onChange={(e) => setManualArtist(e.target.value)}
                placeholder="Nombre del artista"
                className="w-full min-h-[42px] bg-black border border-white/15 focus:border-[#FF0000] rounded-xl px-3 text-sm text-white outline-none"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveManual}
            disabled={!manualTitle.trim() || !manualArtist.trim()}
            className="w-full min-h-[42px] bg-[#FF0000] hover:bg-[#E60000] disabled:opacity-45 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Elegir canción</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Search Mode Filter */}
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Tipo de búsqueda">
            {(
              [
                { id: 'song', label: 'Por canción' },
                { id: 'artist', label: 'Por artista' },
                { id: 'all', label: 'Todo' },
              ] as const
            ).map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF0000] border-[#FF0000] text-white'
                      : 'bg-[#121212] border-white/10 text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#B3B3B3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="music-search-input" className="sr-only">
              Buscar canción o artista
            </label>
            <input
              id="music-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === 'artist' ? 'Buscar artista...' : 'Buscar canción...'
              }
              className="w-full min-h-[44px] bg-[#121212] border border-white/15 focus:border-[#FF0000] rounded-xl pl-10 pr-10 text-sm text-white outline-none"
            />
            {loading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <BrandCrest size="xs" showWordmark={false} animated />
              </div>
            )}
          </div>

          {/* Search Results */}
          {loading && (
            <div className="bg-[#121212] border border-white/10 rounded-xl px-3 py-2.5">
              <BrandLoader size="xs" label="Buscando canciones..." />
            </div>
          )}

          {searchError && (
            <p className="text-xs text-[#B3B3B3] px-1">
              {searchError}. Usa registro manual.
            </p>
          )}

          {!loading && hasSearched && !searchError && results.length === 0 && (
            <p className="text-xs text-[#B3B3B3] px-1">
              Sin resultados. Prueba registro manual.
            </p>
          )}

          {results.length > 0 && (
            <div className="bg-[#121212] border border-white/15 rounded-xl divide-y divide-white/10 max-h-56 overflow-y-auto">
              {results.map((track) => (
                <button
                  key={`${track.title}-${track.artist}`}
                  type="button"
                  onClick={() => handleSelectTrack(track)}
                  className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  {track.artworkUrl ? (
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      className="w-10 h-10 rounded-lg object-cover shrink-0 bg-black"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-black flex items-center justify-center shrink-0">
                      <Disc3 className="w-4 h-4 text-[#B3B3B3]" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                    <p className="text-xs text-[#B3B3B3] truncate">{track.artist}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
