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

type SongRef = Pick<MusicInfo, 'trackName' | 'artistName' | 'trackViewUrl'>;

function searchTerms(song: SongRef) {
  return encodeURIComponent(`${song.artistName ?? ''} ${song.trackName ?? ''}`.trim());
}

/** Recherche YouTube (version mobile) du morceau : affichée dans l'app pour l'écouter en entier. */
export function youtubeSearchUrl(song: SongRef): string {
  return `https://m.youtube.com/results?search_query=${searchTerms(song)}`;
}

/** Liens pour écouter le morceau en entier dans les applis de musique (ouvrent l'appli si elle est installée). */
export function fullSongLinks(song: SongRef): { id: string; emoji: string; label: string; url: string }[] {
  const q = searchTerms(song);
  return [
    {
      id: 'apple',
      emoji: '🍎',
      label: 'Apple Music',
      url: song.trackViewUrl ?? `https://music.apple.com/fr/search?term=${q}`,
    },
    { id: 'spotify', emoji: '🟢', label: 'Spotify', url: `https://open.spotify.com/search/${q}` },
    { id: 'ytmusic', emoji: '▶️', label: 'YouTube Music', url: `https://music.youtube.com/search?q=${q}` },
    { id: 'deezer', emoji: '💜', label: 'Deezer', url: `https://www.deezer.com/search/${q}` },
  ];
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
