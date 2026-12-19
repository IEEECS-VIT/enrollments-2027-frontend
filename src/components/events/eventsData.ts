export interface Chapter {
  title: string;
  caption: string;
  stamp: string;
  scene: "crowd" | "stage" | "laptops" | "trophy" | "night";
}

export interface TapeEvent {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  label: string;
  ink: string;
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
        stamp: "SEP 12 2026  18:04",
        scene: "crowd",
      },
      {
        title: "36 hours",
        caption: "Nobody slept. Everybody shipped something.",
        stamp: "SEP 13 2026  03:12",
        scene: "laptops",
      },
      {
        title: "Demo time",
        caption: "Five minutes each. Live demos only.",
        stamp: "SEP 14 2026  15:40",
        scene: "stage",
      },
      {
        title: "The winners",
        caption: "And the trophy goes to...",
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
        stamp: "AUG 22 2026  10:00",
        scene: "laptops",
      },
      {
        title: "The final round",
        caption: "Ten minutes left and the top three swapped places twice.",
        stamp: "AUG 22 2026  13:47",
        scene: "night",
      },
      {
        title: "Podium",
        caption: "Fastest fingers in Vellore.",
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
        stamp: "JUL 18 2026  09:30",
        scene: "crowd",
      },
      {
        title: "Crit wall",
        caption: "Sticky notes everywhere.",
        stamp: "JUL 18 2026  21:15",
        scene: "stage",
      },
      {
        title: "Final screens",
        caption: "Pixel perfect at 8:59am.",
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
        stamp: "APR 05 2026  16:00",
        scene: "crowd",
      },
      {
        title: "Q&A",
        caption: "The questions ran an hour over.",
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
        stamp: "JAN 20 2026  18:30",
        scene: "crowd",
      },
      {
        title: "After dark",
        caption: "The playlist was questionable. The vibes were not.",
        stamp: "JAN 20 2026  22:10",
        scene: "night",
      },
    ],
  },
];
