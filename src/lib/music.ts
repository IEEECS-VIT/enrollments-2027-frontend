// Edit, reorder, add or remove rows here. Use a direct HTTPS audio URL or
// put shareable audio in public/tracks/ and use "/tracks/song.mp3".
// Omit previewLink for full tracks. Redeploy to publish playlist changes.
export interface Track {
  title: string;
  artist: string;
  src: string;
  cover?: string;
  previewLink?: string;
  localPreview?: string;
}

export const PLAYLIST: readonly Track[] = [
  {
    title: "Sunflower",
    localPreview: "/music/sunflower.mp3",
    artist: "Post Malone, Swae Lee",
    src: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/4b/30/2c/4b302cb6-7a14-5464-4e97-0577e9d0be49/18UMGIM82277.rgb.jpg/100x100bb.jpg",
    previewLink: "https://music.apple.com/us/album/sunflower-spider-man-into-the-spider-verse/1445949265?i=1445949267",
  },
  {
    title: "Hotel California",
    localPreview: "/music/hotel-california.mp3",
    artist: "Eagles",
    src: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/88/c5/10/88c510d0-aedc-5cfa-7927-c4cb189dd66a/mzaf_259643292410212874.plus.aac.p.m4a",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/88/16/2c/88162c3d-46db-8321-61f3-3a47404cfe76/075596050920.jpg/100x100bb.jpg",
    previewLink: "https://music.apple.com/us/album/hotel-california/635770200?i=635770202",
  },
  {
    title: "Dance With Me Tonight",
    localPreview: "/music/dance-with-me-tonight.mp3",
    artist: "Olly Murs",
    src: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/35/17/0d/35170d79-a9a9-0d08-a4eb-2b7437ad4e84/mzaf_3235816622792932218.plus.aac.p.m4a",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/97/5f/80/975f80aa-a1e1-adaf-99f8-6500d1fd6340/mzi.imuxiltf.jpg/100x100bb.jpg",
    previewLink: "https://music.apple.com/us/album/dance-with-me-tonight/503236352?i=503236359",
  },
  {
    title: "DtMF",
    localPreview: "/music/dtmf.mp3",
    artist: "Bad Bunny",
    src: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d9/ea/9c/d9ea9c1c-4b31-c448-0882-f9bae822e1fd/mzaf_3206041669449949150.plus.aac.p.m4a",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/90/5e/7e/905e7ed5-a8fa-a8f3-cd06-0028fdf3afaa/199066342442.jpg/100x100bb.jpg",
    previewLink: "https://music.apple.com/us/album/dtmf/1787022393?i=1787023936",
  },
  {
    title: "Am I Dreaming",
    artist: "Metro Boomin, A$AP Rocky & Roisee",
    localPreview: "/music/am-i-dreaming.mp3",
    src: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/10/83/4f/10834fcf-1bc6-46e9-1bbe-4e4dfaf997c3/mzaf_11588678333799017051.plus.aac.p.m4a",
    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/c9/ca/6b/c9ca6b51-87a9-4a13-d37f-24535687023d/23UMGIM63882.rgb.jpg/100x100bb.jpg",
    previewLink: "https://music.apple.com/us/album/am-i-dreaming/1690685331?i=1690685353",
  },
];
