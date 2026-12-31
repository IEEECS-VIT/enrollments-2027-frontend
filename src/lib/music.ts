// Full tracks are served from public/music/full/.
export interface Track {
  title: string;
  artist: string;
  src: string;
  cover?: string;
  effect?: "retro-tv" | "comic-glitch";
  effectRepeatChance?: number;
}

export const PLAYLIST: readonly Track[] = [
  {
    title: "DtMF",
    artist: "Bad Bunny",
    src: "/music/full/dtmf.mp3",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/90/5e/7e/905e7ed5-a8fa-a8f3-cd06-0028fdf3afaa/199066342442.jpg/100x100bb.jpg",
  },
  {
    title: "Am I Dreaming",
    artist: "Metro Boomin, A$AP Rocky & Roisee",
    src: "/music/full/am-i-dreaming.mp3",
    effect: "comic-glitch",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/c9/ca/6b/c9ca6b51-87a9-4a13-d37f-24535687023d/23UMGIM63882.rgb.jpg/100x100bb.jpg",
  },
  {
    title: "Sunflower",
    artist: "Post Malone & Swae Lee",
    src: "/music/full/sunflower.mp3",
    effect: "comic-glitch",
    effectRepeatChance: 0.25,
    cover: "/music/sunflower.jpg",
  },
  {
    title: "Nice to Meet Ya",
    artist: "Niall Horan",
    src: "/music/full/nice-to-meet-ya.mp3",
    cover: "/music/nice-to-meet-ya.jpg",
  },
  {
    title: "Now or Never",
    artist: "Kendrick Lamar feat. Mary J. Blige",
    src: "/music/full/now-or-never.mp3",
    cover: "/music/now-or-never.jpg",
  },
  {
    title: "24K Magic",
    artist: "Bruno Mars",
    src: "/music/full/24k-magic.mp3",
    cover: "/music/24k-magic.jpg",
  },
  {
    title: "Shape of You",
    artist: "Ed Sheeran",
    src: "/music/full/shape-of-you.mp3",
    cover: "/music/shape-of-you.jpg",
  },
  {
    title: "ALL CAPS",
    artist: "Madvillain",
    src: "/music/full/all-caps.mp3",
    cover: "/music/all-caps.png",
    effect: "retro-tv",
  },
];
