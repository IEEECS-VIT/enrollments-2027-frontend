export interface Chapter {
  title: string;
    caption: string;
  body: string;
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

// Real IEEE-CS VIT events, from their graVITas'26 listings (gravitas.vit.ac.in)
// and ieeecsvit.com. New tapes follow the original five to preserve their numbering.
export const EVENTS: TapeEvent[] = [
  {
    id: "hackbattle",
    title: "hackbattle",
    subtitle: "36 hr hackathon",
    date: "SEP 2026",
    label: "#F3A23A",
    ink: "#1B2A4A",
    length: 90,
    chapters: [
      {
        title: "The call",
        caption: "Innovators, creators and problem-solvers, one hall.",
        body: "HackBattle is IEEE-CS VIT's flagship hackathon, run as part of graVITas'26.",
        stamp: "SEP 23 2026",
        scene: "crowd",
      },
      {
        title: "36 hours",
        caption: "Code. Collaborate. Compete.",
        body: "Teams got 36 hours to take an idea from a blank repo to something that actually works.",
        stamp: "SEP 24 2026",
        scene: "laptops",
      },
      {
        title: "Ship it",
        caption: "Ideas into impactful solutions.",
        body: "The hack wrapped on 25 September, with teams showing what they built.",
        stamp: "SEP 25 2026",
        scene: "stage",
      },
    ],
  },
  {
    id: "battlecode",
    title: "battlecode",
    subtitle: "1v1 coding battles",
    date: "SEP 2026",
    label: "#F2D14B",
    ink: "#3A1E10",
    length: 60,
    chapters: [
      {
        title: "Head to head",
        caption: "Algorithms in play.",
        body: "A solo coding contest where you face opponents in head-to-head battles.",
        stamp: "SEP 28 2026  10:00",
        scene: "laptops",
      },
      {
        title: "New twist",
        caption: "Every stage changes the game.",
        body: "Each stage adds a new strategic twist, testing your programming under pressure right to the end.",
        stamp: "SEP 28 2026",
        scene: "night",
      },
      {
        title: "Last one standing",
        caption: "Eight hours, one winner.",
        body: "Played from 10am to 6pm in SJT G18 and G20.",
        stamp: "SEP 28 2026  18:00",
        scene: "trophy",
      },
    ],
  },
  {
    id: "wtf",
    title: "wtf",
    subtitle: "what the flag · ctf",
    date: "SEP 2026",
    label: "#E9E2CF",
    ink: "#2D4E8A",
    length: 60,
    chapters: [
      {
        title: "What the Flag",
        caption: "Yes, that's what WTF stands for.",
        body: "A capture-the-flag event at graVITas'26, with challenges in web exploits, digital forensics and reverse engineering.",
        stamp: "SEP 26 2026",
        scene: "laptops",
      },
      {
        title: "Capture",
        caption: "Every flag was hidden on purpose.",
        body: "Players break into deliberately vulnerable challenges and hunt down the hidden flags to score.",
        stamp: "SEP 26 2026",
        scene: "night",
      },
    ],
  },
  {
    id: "redefine",
    title: "redefine",
    subtitle: "overnight design sprint",
    date: "SEP 2026",
    label: "#E5533D",
    ink: "#2B0F0A",
    length: 60,
    chapters: [
      {
        title: "The brief",
        caption: "Same layouts, same safe vibes. Not here.",
        body: "An overnight design sprint at graVITas'26: teams of five rethinking app designs that all look alike.",
        stamp: "SEP 25 2026  09:00",
        scene: "crowd",
      },
      {
        title: "Overnight",
        caption: "Shades, spacing, pixels.",
        body: "Teams spent the night in the Sarojini Naidu Gallery refining colours, spacing and alignment in Figma.",
        stamp: "SEP 25 2026",
        scene: "night",
      },
      {
        title: "Final screens",
        caption: "Final Figma frames saved. Laptops close at 6 AM.",
        body: "The sprint closed at 6 AM on 26 September.",
        stamp: "SEP 26 2026  06:00",
        scene: "stage",
      },
    ],
  },
  {
    id: "cicada",
    title: "cicada 2067",
    subtitle: "cipher hunt",
    date: "SEP 2026",
    label: "#2BA3A0",
    ink: "#10233A",
    length: 60,
    chapters: [
      {
        title: "The awakening",
        caption: "A line of corrupted code, and the hunt begins.",
        body: "Round 0: a three-hour solo warm-up of cryptic puzzles that sets up the story.",
        stamp: "SEP 21 2026  08:00",
        scene: "laptops",
      },
      {
        title: "Descent",
        caption: "Codes, ciphers, hidden patterns.",
        body: "Round 1: teams of five work through harder and harder puzzles while the rankings shift in real time.",
        stamp: "SEP 21 2026",
        scene: "night",
      },
      {
        title: "The final cipher",
        caption: "Only the top players get this far.",
        body: "Round 2: the deepest layer of the puzzle vault and a race for the podium, wrapping at 8pm in the Homi Bhabha Gallery.",
        stamp: "SEP 21 2026  20:00",
        scene: "trophy",
      },
    ],
  },
  // https://www.linkedin.com/posts/ieee-cs-vit_ieeecomputersocietyvit-vitvellore-yantra2026-activity-7442228461282406400-mxZa
  {
    id: "model-arena",
    title: "model arena",
    subtitle: "machine learning hackathon",
    date: "2026",
    label: "#AB92EB",
    ink: "#20183E",
    length: 60,
    chapters: [
      {
        title: "Model Arena",
        caption: "In this machine learning hackathon, participants build models to solve a real-world problem.",
        body: "IEEE-CS VIT hosted Model Arena as part of Yantra at VIT Vellore.",
        stamp: "ML HACKATHON",
        scene: "crowd",
      },
      {
        title: "Train a model",
        caption: "What can a model learn from the data? Train it on examples and see how it handles new ones.",
        body: "Participants try different approaches to the same problem and compare their predictions.",
        stamp: "TRAINING",
        scene: "laptops",
      },
      {
        title: "Test and refine",
        caption: "Look at the predictions the model got wrong. What could you change to improve the next run?",
        body: "Testing a change against earlier results shows whether it improved the model.",
        stamp: "EVALUATION",
        scene: "laptops",
      },
    ],
  },
  // https://www.linkedin.com/posts/ieee-cs-vit_ieeecomputersocietyvit-vitvellore-riviera2026-activity-7443310882236907520-axYO
  {
    id: "emerald-city",
    title: "emerald city",
    subtitle: "campus treasure hunt",
    date: "2026",
    label: "#45C881",
    ink: "#0B3226",
    length: 60,
    chapters: [
      {
        title: "Emerald City",
        caption: "Teams follow clues and tackle challenges across VIT Vellore in this campus treasure hunt.",
        body: "IEEE-CS VIT hosted Emerald City as part of Riviera at VIT Vellore.",
        stamp: "TREASURE HUNT",
        scene: "crowd",
      },
      {
        title: "Read the clue",
        caption: "A clue could point to more than one place. Compare ideas with your teammates and pick a route.",
        body: "Teams use the clues to work out where to go next on campus.",
        stamp: "CLUES",
        scene: "crowd",
      },
      {
        title: "On the move",
        caption: "When a lead falls through, retrace your steps. A detail someone else spotted could get you back on track.",
        body: "The hunt rewards observation, quick decisions and teamwork.",
        stamp: "TEAMWORK",
        scene: "crowd",
      },
    ],
  },
];
