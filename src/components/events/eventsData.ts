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

// Real IEEE-CS VIT events, from their graVITas'25 listings (gravitas.vit.ac.in)
// and ieeecsvit.com. HackBattle, the flagship, comes first; the rest run newest first.
export const EVENTS: TapeEvent[] = [
  {
    id: "hackbattle",
    title: "hackbattle",
    subtitle: "36 hr hackathon",
    date: "SEP 2025",
    label: "#F3A23A",
    ink: "#1B2A4A",
    length: 90,
    chapters: [
      {
<<<<<<< Updated upstream
        title: "The call",
        caption: "Innovators, creators and problem-solvers, one hall.",
        body: "HackBattle is IEEE-CS VIT's flagship hackathon, run as part of graVITas'25.",
        stamp: "SEP 23 2025",
=======
        title: "The build-up",
        caption: "Two weeks out. The posters went up and the forms flooded in.",
        stamp: "SEP 12 2026  18:04",
>>>>>>> Stashed changes
        scene: "crowd",
      },
      {
        title: "36 hours",
<<<<<<< Updated upstream
        caption: "Code. Collaborate. Compete.",
        body: "Teams got 36 hours to take an idea from a blank repo to something that actually works.",
        stamp: "SEP 24 2025",
        scene: "laptops",
      },
      {
        title: "Ship it",
        caption: "Ideas into impactful solutions.",
        body: "The hack wrapped on 25 September, with teams showing what they built.",
        stamp: "SEP 25 2025",
        scene: "stage",
      },
    ],
  },
  {
    id: "battlecode",
    title: "battlecode",
    subtitle: "1v1 coding battles",
    date: "SEP 2025",
    label: "#F2D14B",
    ink: "#3A1E10",
    length: 60,
    chapters: [
      {
        title: "Head to head",
        caption: "Algorithms in play.",
        body: "A solo coding contest where you face opponents in head-to-head battles.",
        stamp: "SEP 28 2025  10:00",
        scene: "laptops",
      },
      {
        title: "New twist",
        caption: "Every stage changes the game.",
        body: "Each stage adds a new strategic twist, testing your programming under pressure right to the end.",
        stamp: "SEP 28 2025",
        scene: "night",
      },
      {
        title: "Last one standing",
        caption: "Eight hours, one winner.",
        body: "Played from 10am to 6pm in SJT G18 and G20.",
        stamp: "SEP 28 2025  18:00",
=======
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
>>>>>>> Stashed changes
        scene: "trophy",
      },
    ],
  },
  {
    id: "wtf",
    title: "wtf",
    subtitle: "what the flag · ctf",
    date: "SEP 2025",
    label: "#E9E2CF",
    ink: "#2D4E8A",
    length: 60,
    chapters: [
      {
        title: "What the Flag",
        caption: "Yes, that's what WTF stands for.",
        body: "A capture-the-flag event at graVITas'25, with challenges in web exploits, digital forensics and reverse engineering.",
        stamp: "SEP 26 2025",
        scene: "laptops",
      },
      {
        title: "Capture",
        caption: "Every flag was hidden on purpose.",
        body: "Players break into deliberately vulnerable challenges and hunt down the hidden flags to score.",
        stamp: "SEP 26 2025",
        scene: "night",
      },
    ],
  },
  {
    id: "redefine",
    title: "redefine",
    subtitle: "overnight design sprint",
    date: "SEP 2025",
    label: "#E5533D",
    ink: "#2B0F0A",
  length: 60,
    chapters: [
      {
        title: "The brief",
<<<<<<< Updated upstream
        caption: "Same layouts, same safe vibes. Not here.",
        body: "An overnight design sprint at graVITas'25: teams of five rethinking app designs that all look alike.",
        stamp: "SEP 25 2025  09:00",
        scene: "crowd",
      },
      {
        title: "Overnight",
        caption: "Shades, spacing, pixels.",
        body: "Sixteen hours in the Sarojini Naidu Gallery, sweating colour, alignment and the small details that make an app stand out.",
        stamp: "SEP 25 2025",
        scene: "night",
      },
      {
        title: "Final screens",
        caption: "Pencils down at 1am.",
        body: "The sprint closed at 1am on 26 September.",
        stamp: "SEP 26 2025  01:00",
        scene: "stage",
      },
    ],
  },
  {
    id: "cicada",
    title: "cicada 3300",
    subtitle: "cipher hunt",
    date: "SEP 2025",
    label: "#2BA3A0",
    ink: "#10233A",
    length: 60,
    chapters: [
      {
        title: "The awakening",
        caption: "A line of corrupted code, and the hunt begins.",
        body: "Round 0: a three-hour solo warm-up of cryptic puzzles that sets up the story.",
        stamp: "SEP 21 2025  08:00",
        scene: "laptops",
      },
      {
        title: "Descent",
        caption: "Codes, ciphers, hidden patterns.",
        body: "Round 1: teams of five work through harder and harder puzzles while the rankings shift in real time.",
        stamp: "SEP 21 2025",
        scene: "night",
      },
      {
        title: "The final cipher",
        caption: "Only the top players get this far.",
        body: "Round 2: the deepest layer of the puzzle vault and a race for the podium, wrapping at 8pm in the Homi Bhabha Gallery.",
        stamp: "SEP 21 2025  20:00",
=======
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
>>>>>>> Stashed changes
        scene: "trophy",
      },
    ],
  },
<<<<<<< Updated upstream
=======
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
>>>>>>> Stashed changes
];
