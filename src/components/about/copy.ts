export interface AboutCard {
  kicker: string;
  title: string;
  tagline: string;
  body: string;
  points: string[];
  accent: string;
  ink: string;
}

export const ABOUT_CARDS: AboutCard[] = [
  {
    kicker: "who we are",
    title: "IEEE-CS",
    tagline: "VIT Vellore's computer society.",
    body: "Since 2012, a hub at VIT where students learn, experiment and build real-world solutions together.",
    points: ["Builders", "Designers", "Organisers", "Friends"],
    accent: "#E4F24A",
    ink: "#1D5FA8",
  },
  {
    kicker: "what we do",
    title: "Domains",
    tagline: "Tech · Design · Management",
    body: "Tech builds it, Design shapes it, Management brings people to it.",
    points: ["Tech", "Design", "Management"],
    accent: "#2FDB8F",
    ink: "#5B3DF5",
  },
  {
    kicker: "what we run",
    title: "Events",
    tagline: "Events all year round.",
    body: "Crack ciphers in Cicada 2067, capture flags in WTF, and code under pressure in BattleCode.",
    points: ["HackBattle", "Redefine", "Cicada 2067", "WTF", "BattleCode", "Model Arena", "Emerald City"],
    accent: "#FF4FA3",
    ink: "#FF5A1F",
  },
  {
    kicker: "by the numbers",
    title: "The crew",
    tagline: "We live in a computer society.",
    body: "Part of IEEE Region 10, Madras Section, and run by students who build, organise and keep it going.",
    points: ["Founded: 2012", "Region 10 · Madras", "Events: 11 and counting"],
    accent: "#7A5CFA",
    ink: "#F0388F",
  },
  {
    kicker: "enrollments 2027",
    title: "Your turn",
    tagline: "Now it's your turn.",
    body: "Pick up to two domains, clear Round 01, and start building with us.",
    points: ["Pick a domain", "Clear the rounds", "Join the crew"],
    accent: "#F27A1A",
    ink: "#1D5FA8",
  },
];
