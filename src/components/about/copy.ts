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
    body: "We build projects and run student events together.",
    points: ["Builders", "Designers", "Organisers", "Friends"],
    accent: "#E4F24A",
    ink: "#1D5FA8",
  },
  {
    kicker: "what we do",
    title: "Domains",
    tagline: "Tech · Design · Management",
    body: "Plan the event, design the experience and build the tools.",
    points: ["Tech", "Design", "Management"],
    accent: "#2FDB8F",
    ink: "#5B3DF5",
  },
  {
    kicker: "what we run",
    title: "Events",
    tagline: "From the first brief to demo day.",
    body: "Explore the tapes to see what happened on campus.",
    points: ["hack-a-thon '26", "code rush", "design jam", "tech talk: ai"],
    accent: "#FF4FA3",
    ink: "#FF5A1F",
  },
  {
    kicker: "behind the scenes",
    title: "The crew",
    tagline: "Find the work you enjoy.",
    body: "Join a team or try a new role on your next project.",
    points: ["Build a website", "Design an interface", "Organise a workshop"],
    accent: "#7A5CFA",
    ink: "#F0388F",
  },
  {
    kicker: "enrollments 2027",
    title: "Your turn",
    tagline: "Now it's your turn.",
    body: "Explore the domains and choose where to apply.",
    points: ["Pick a domain", "Clear the rounds", "Join the crew"],
    accent: "#F27A1A",
    ink: "#1D5FA8",
  },
];
