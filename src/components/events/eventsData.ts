// Placeholder events. Each one is a cassette holding a short "documentary":
// a few chapters, each with footage (drawn), a caption and a write-up.
// Swap the copy and add real photos/clips later.

export interface Chapter {
  title: string;
  /** Burned-in subtitle shown over the footage. */
  caption: string;
  body: string;
  /** Camcorder date stamp for this chapter. */
  stamp: string;
  /** Which drawn scene stands in for the footage until real media exists. */
  scene: "crowd" | "stage" | "laptops" | "trophy" | "night";
}

export interface TapeEvent {
  id: string;
  /** Handwritten on the label. */
  title: string;
  /** Small print on the label. */
  subtitle: string;
  date: string;
  /** Label colour, and the ink used for the handwriting. */
  label: string;
  ink: string;
  /** Tape length printed on the shell, purely decorative. */
  length: 60 | 90;
  chapters: Chapter[];
}

export const EVENTS: TapeEvent[] = [
  {
    id: "hackathon",
    title: "hack-a-thon '26",
    subtitle: "36 hrs · 400 hackers",
    date: "SEP 2026",
    label: "#F3A23A",
    ink: "#1B2A4A",
    length: 90,
    chapters: [
      {
        title: "The build-up",
        caption: "Two weeks out. The posters went up and the forms flooded in.",
        body: "Placeholder: how the hackathon came together, who organised it and how many teams signed up.",
        stamp: "SEP 12 2026  18:04",
        scene: "crowd",
      },
      {
        title: "36 hours",
        caption: "Nobody slept. Everybody shipped something.",
        body: "Placeholder: the problem statements, the mentors, the 3am pizza run and the bugs that almost won.",
        stamp: "SEP 13 2026  03:12",
        scene: "laptops",
      },
      {
        title: "Demo time",
        caption: "Five minutes each. Live demos only.",
        body: "Placeholder: the final pitches and the projects that stood out.",
        stamp: "SEP 14 2026  15:40",
        scene: "stage",
      },
      {
        title: "The winners",
        caption: "And the trophy goes to...",
        body: "Placeholder: winning teams, prizes and where their projects went next.",
        stamp: "SEP 14 2026  19:22",
        scene: "trophy",
      },
    ],
  },
  {
    id: "code-rush",
    title: "code rush",
    subtitle: "competitive coding",
    date: "AUG 2026",
    label: "#2BA3A0",
    ink: "#10233A",
    length: 60,
    chapters: [
      {
        title: "Lights on",
        caption: "Three rounds. One leaderboard.",
        body: "Placeholder: the format of the contest and how many people took part.",
        stamp: "AUG 22 2026  10:00",
        scene: "laptops",
      },
      {
        title: "The final round",
        caption: "Ten minutes left and the top three swapped places twice.",
        body: "Placeholder: the hardest problem of the night and who cracked it.",
        stamp: "AUG 22 2026  13:47",
        scene: "night",
      },
      {
        title: "Podium",
        caption: "Fastest fingers in Vellore.",
        body: "Placeholder: results and prizes.",
        stamp: "AUG 22 2026  15:05",
        scene: "trophy",
      },
    ],
  },
  {
    id: "design-jam",
    title: "design jam",
    subtitle: "24 hr ui sprint",
    date: "JUL 2026",
    label: "#E5533D",
    ink: "#2B0F0A",
    length: 60,
    chapters: [
      {
        title: "The brief",
        caption: "One prompt. Every team read it differently.",
        body: "Placeholder: the theme and the tools teams were allowed to use.",
        stamp: "JUL 18 2026  09:30",
        scene: "crowd",
      },
      {
        title: "Crit wall",
        caption: "Sticky notes everywhere.",
        body: "Placeholder: the mid-way critique and what the judges looked for.",
        stamp: "JUL 18 2026  21:15",
        scene: "stage",
      },
      {
        title: "Final screens",
        caption: "Pixel perfect at 8:59am.",
        body: "Placeholder: the winning designs.",
        stamp: "JUL 19 2026  09:01",
        scene: "trophy",
      },
    ],
  },
  {
    id: "tech-talk",
    title: "tech talk: ai",
    subtitle: "speaker session",
    date: "APR 2026",
    label: "#E9E2CF",
    ink: "#2D4E8A",
    length: 90,
    chapters: [
      {
        title: "Full house",
        caption: "Every seat taken, people sitting on the stairs.",
        body: "Placeholder: who the speaker was and what the talk covered.",
        stamp: "APR 05 2026  16:00",
        scene: "crowd",
      },
      {
        title: "Q&A",
        caption: "The questions ran an hour over.",
        body: "Placeholder: the best questions from the floor.",
        stamp: "APR 05 2026  17:48",
        scene: "stage",
      },
    ],
  },
  {
    id: "freshers",
    title: "freshers' night",
    subtitle: "welcome to the crew",
    date: "JAN 2026",
    label: "#F2D14B",
    ink: "#3A1E10",
    length: 60,
    chapters: [
      {
        title: "Say hi",
        caption: "New faces, old jokes.",
        body: "Placeholder: the welcome event for new members.",
        stamp: "JAN 20 2026  18:30",
        scene: "crowd",
      },
      {
        title: "After dark",
        caption: "The playlist was questionable. The vibes were not.",
        body: "Placeholder: games, music and how the night ended.",
        stamp: "JAN 20 2026  22:10",
        scene: "night",
      },
    ],
  },
];
