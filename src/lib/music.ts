// Tracks for the site's iPod player. Put the audio files in public/music/
// (and optional square cover art next to them), then list them here in order.
// Only use music the chapter has the rights to share.

export interface Track {
  title: string;
  artist: string;
  /** Path under public/, e.g. "/music/track-1.mp3". */
  src: string;
  /** Optional square cover image under public/. */
  cover?: string;
}

export const PLAYLIST: readonly Track[] = [
  // { title: "Song name", artist: "Artist", src: "/music/song.mp3", cover: "/music/song.jpg" },
];
