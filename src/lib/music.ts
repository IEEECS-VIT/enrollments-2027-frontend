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
  { title: "Sunflower", artist: "Post Malone, Swae Lee", src: "/music/Sunflower - Spider-Man Into the Spider-Verse.mp3", cover: "/music/Sunflower - Spider-Man Into the Spider-Verse.jpg" },
  { title: "Hotel California", artist: "Eagles", src: "/music/Hotel California - 2013 Remaster.mp3", cover: "/music/Hotel California - 2013 Remaster.jpg" },
  { title: "Dance With Me Tonight", artist: "Olly Murs", src: "/music/Dance With Me Tonight.mp3", cover: "/music/Dance With Me Tonight.jpg" },
  { title: "DtMF", artist: "Bad Bunny", src: "/music/DtMF.mp3", cover: "/music/DtMF.jpg" },
];
