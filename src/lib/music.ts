import type { MusicInfo } from './items';

/** Recherche de morceaux via l'iTunes Search API (gratuite, sans clé). */
export async function searchSongs(term: string, signal?: AbortSignal): Promise<MusicInfo[]> {
  const query = term.trim();
  if (query.length < 2) return [];

  const url =
    'https://itunes.apple.com/search?' +
    new URLSearchParams({ term: query, entity: 'song', country: 'FR', limit: '25' }).toString();
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`iTunes Search a répondu ${response.status}`);

  const json = (await response.json()) as { results: ItunesTrack[] };
  return json.results
    .filter((r) => r.kind === 'song' && r.trackName && r.artistName)
    .map((r) => ({
      trackId: r.trackId,
      trackName: r.trackName,
      artistName: r.artistName,
      // Pochette en meilleure qualité que la 100×100 renvoyée par défaut.
      artworkUrl: r.artworkUrl100?.replace('100x100bb', '300x300bb'),
      previewUrl: r.previewUrl,
      trackViewUrl: r.trackViewUrl,
    }));
}

/** Page song.link qui propose le morceau sur Spotify, Apple Music, YouTube… */
export function songLinkUrl(music: MusicInfo): string | null {
  if (music.trackId) return `https://song.link/i/${music.trackId}`;
  if (music.trackViewUrl) return `https://song.link/${music.trackViewUrl}`;
  return null;
}

type ItunesTrack = {
  kind?: string;
  trackId: number;
  trackName: string;
  artistName: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
};
