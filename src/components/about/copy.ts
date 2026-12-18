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
    body: "Placeholder: two lines on who we are and why the chapter exists.",
    points: ["Builders", "Designers", "Organisers", "Friends"],
    accent: "#E4F24A",
    ink: "#1D5FA8",
  },
  {
    kicker: "what we do",
    title: "Domains",
    tagline: "Tech · Design · Management",
    body: "Placeholder: one line on how the three domains work together.",
    points: ["Tech", "Design", "Management"],
    accent: "#2FDB8F",
    ink: "#5B3DF5",
  },
  {
    kicker: "what we run",
    title: "Events",
    tagline: "Placeholder: events tagline.",
    body: "Placeholder: one line on the events we run every year.",
    points: ["hack-a-thon '26", "code rush", "design jam", "tech talk: ai"],
    accent: "#FF4FA3",
    ink: "#FF5A1F",
  },
  {
    kicker: "by the numbers",
    title: "The crew",
    tagline: "Placeholder: numbers tagline.",
    body: "Placeholder: one line about the people behind it.",
    points: ["Founded: placeholder", "Members: placeholder", "Events a year: placeholder"],
    accent: "#7A5CFA",
    ink: "#F0388F",
  },
  {
    kicker: "enrollments 2027",
    title: "Your turn",
    tagline: "Now it's your turn.",
    body: "Placeholder: one line inviting people to enroll.",
    points: ["Pick a domain", "Clear the rounds", "Join the crew"],
    accent: "#F27A1A",
    ink: "#1D5FA8",
  },
];
