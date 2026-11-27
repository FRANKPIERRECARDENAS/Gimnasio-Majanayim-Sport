import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseItunesResults,
  parseSpotifyTracks,
  pickBestPreviewTrack,
} from './musicSearch';

test('parseItunesResults extracts title, artist, artwork, previewUrl and deduplicates tracks', () => {
  const tracks = parseItunesResults({
    results: [
      {
        trackName: 'Eye of the Tiger',
        artistName: 'Survivor',
        artworkUrl100: 'https://example.com/art1.jpg',
        previewUrl: 'https://audio-ssl.itunes.apple.com/preview1.m4a',
      },
      {
        trackName: 'Eye of the Tiger',
        artistName: 'Survivor',
        artworkUrl100: 'https://example.com/art1.jpg',
        previewUrl: 'https://audio-ssl.itunes.apple.com/preview1.m4a',
      },
      {
        trackName: 'Till I Collapse',
        artistName: 'Eminem',
        artworkUrl60: 'http://insecure.example.com/art2.jpg',
        previewUrl: 'http://insecure.example.com/preview2.m4a',
      },
    ],
  });

  assert.equal(tracks.length, 2);
  assert.deepEqual(tracks[0], {
    title: 'Eye of the Tiger',
    artist: 'Survivor',
    artworkUrl: 'https://example.com/art1.jpg',
    previewUrl: 'https://audio-ssl.itunes.apple.com/preview1.m4a',
    source: 'itunes',
  });
  assert.deepEqual(tracks[1], {
    title: 'Till I Collapse',
    artist: 'Eminem',
    artworkUrl: undefined,
    previewUrl: undefined,
    source: 'itunes',
  });
});

test('parseSpotifyTracks extracts track title, joined artists, artwork, and previewUrl', () => {
  const tracks = parseSpotifyTracks({
    tracks: {
      items: [
        {
          name: 'Stronger',
          artists: [{ name: 'Kanye West' }],
          preview_url: 'https://p.scdn.co/mp3-preview/stronger',
          album: {
            images: [
              { url: 'https://i.scdn.co/image/big.jpg' },
              { url: 'https://i.scdn.co/image/small.jpg' },
            ],
          },
        },
      ],
    },
  });

  assert.equal(tracks.length, 1);
  assert.deepEqual(tracks[0], {
    title: 'Stronger',
    artist: 'Kanye West',
    artworkUrl: 'https://i.scdn.co/image/small.jpg',
    previewUrl: 'https://p.scdn.co/mp3-preview/stronger',
    source: 'spotify',
  });
});

test('pickBestPreviewTrack prioritizes matching title and artist with valid previewUrl', () => {
  const selected = pickBestPreviewTrack(
    [
      { title: 'Numb (Instrumental)', artist: 'Someone Else', previewUrl: 'https://example.com/inst.m4a' },
      { title: 'Numb', artist: 'Linkin Park', previewUrl: 'https://example.com/numb.m4a' },
    ],
    'Numb',
    'Linkin Park',
  );
  assert.equal(selected?.previewUrl, 'https://example.com/numb.m4a');
});
