// Round 2 domain configuration (no placeholder dates, rooms, or dummy links).
// The backend supplies deadlines and attempt data. Design briefs are published here.
export const CC_CONTEST_URL = "https://www.hackerrank.com/ieee-cs-competitive-programming-round-2";
// Set NEXT_PUBLIC_MANAGEMENT_CALENDLY_URL in deployment env to activate the Calendly booking button.

export type Round2DomainId = "tech" | "design" | "management";

export interface Round2TrackBrief {
  id: string;
  label: string;
  title: string;
  summary: string;
  highlights: readonly string[];
  resources: readonly { label: string; href: string; kind: "PDF" | "DRIVE" | "DOCS" | "LINK" }[];
  generalInstructions?: readonly string[];
  tasks?: readonly {
    title: string;
    description: string;
    focus: string;
    references?: readonly { file: string; alt: string; width: number; height: number }[];
  }[];
}

export interface Round2DomainConfig {
  id: Round2DomainId;
  name: string;
  shortLabel: string;
  parentDomain: string;
  ink: string;
  inkSoft: string;
  inkDark: string;
  route: string;
  deviceName: string;
  deviceSerial: string;
  deviceCode: string;
  deviceSpec: string;
  headline: string;
  subtitle: string;
  taskFileLabel: string;
  /** Optional hosted PDF URL when a static PDF is published alongside the app. */
  taskPdfUrl: string | null;
  /** Optional external Drive folder URL (leave null if links come from backend prompt). */
  taskExternalUrl: string | null;
  /** Optional Calendly URL for Management Group Discussion bookings. */
  externalCalendlyUrl: string | null;
  tracks: readonly Round2TrackBrief[];
  notesPlaceholder: string;
}

const MANAGEMENT_CALENDLY_URL =
  process.env.NEXT_PUBLIC_MANAGEMENT_CALENDLY_URL?.trim() || null;

export const ROUND2_DOMAINS: Record<Round2DomainId, Round2DomainConfig> = {
  tech: {
    id: "tech",
    name: "Tech",
    shortLabel: "TECH",
    parentDomain: "TECH",
    ink: "#5B3DF5",
    inkSoft: "#EAE6FF",
    inkDark: "#38229E",
    route: "/round-2/tech",
    deviceName: "SATA 3.5\" Hard Disk Drive",
    deviceSerial: "CS-HDD-2027-01",
    deviceCode: "TECH_R2_TASK.BIN",
    deviceSpec: "WEB · AI/ML · CC · APP",
    headline: "Tech Round 2",
    subtitle: "Open the hard drive to view your assigned task, then submit your GitHub repository below.",
    taskFileLabel: "TECH_R2_PROMPT",
    taskPdfUrl: null,
    taskExternalUrl: null,
    externalCalendlyUrl: null,
    tracks: [
      {
        id: "web",
        label: "Web",
        title: "Web Development",
        summary:
          "Ship a working, responsive web implementation for your assigned Round 2 task. Share a clean public GitHub repository with setup instructions and a live deployment link if you have one.",
        highlights: [
          "Public GitHub repository with a clear README and setup steps",
          "Optional live deployment URL (Vercel, Netlify, or Render) in Other Links",
          "Clean layout across mobile and desktop viewports",
        ],
        resources: [],
      },
      {
        id: "aiml",
        label: "AI / ML",
        title: "Q)Explainable Bias Detection and Neutral Text Generation",
        summary: "",
        highlights: [],
        resources: [],
      },
      {
        id: "cc",
        label: "CC",
        title: "Competitive Coding",
        summary:
          "Solve competitive programming problems on HackerRank. Aim for accepted verdicts using efficient solutions.",
        highlights: [
          "Read the contest rules and scoring before starting",
          "Check each problem’s constraints before choosing an approach",
          "Submit your solutions and check verdicts on HackerRank",
        ],
        resources: [],
      },
      {
        id: "app",
        label: "App",
        title: "App Development",
        summary:
          "Push the complete source code to a public GitHub repository with build steps. Attach an APK link or demo recording in Other Links so reviewers can try it quickly.",
        highlights: [
          "Public GitHub repository with full source and build instructions",
          "Optional APK Drive link or screen-recorded demo in Other Links",
          "Clear handling of loading, empty, and error states",
        ],
        resources: [],
      },
    ],
    notesPlaceholder: "Mention your tech stack, setup notes, test credentials (if any), or key trade-offs.",
  },

  design: {
    id: "design",
    name: "Design",
    shortLabel: "DESIGN",
    parentDomain: "DESIGN",
    ink: "#F0388F",
    inkSoft: "#FFE6F2",
    inkDark: "#A6195C",
    route: "/round-2/design",
    deviceName: "MiniDisc Optical Cartridge",
    deviceSerial: "CS-MD-2027-02",
    deviceCode: "DESIGN_R2_BRIEF.MD",
    deviceSpec: "UI/UX · VIDEO EDITING",
    headline: "Design Round 2",
    subtitle: "Slide open the optical cartridge for the tasks for your track, then submit your work below.",
    taskFileLabel: "DESIGN_R2_BRIEF",
    taskPdfUrl: null,
    taskExternalUrl: null,
    externalCalendlyUrl: null,
    tracks: [
      {
        id: "uiux",
        label: "UI / UX",
        title: "Tasks- UI/UX",
        summary: "",
        generalInstructions: [
          "You are free to attempt as many tasks as you wish.",
          "Showcase your skills through a single well-executed submission or demonstrate your versatility across multiple tasks.",
        ],
        highlights: [],
        tasks: [
          {
            title: "Task 01- Thrift Shop to Homepage",
            description: "Design a landing page for an online thrift store creating a distinct visual identity that captures the essence of thrifting while encouraging users to explore the collection.",
            focus: "Focus on visual hierarchy, intuitive navigation, product presentation and effective calls to action.",
          },
          {
            title: "Task 02- Once Upon a Disney Landing Page",
            description: "Design a Disney-inspired landing page that brings the magic of Disney to a digital experience. You may draw inspiration from a particular movie, character, fictional universe or Disney as a whole.",
            focus: "Experiment with typography, colours, illustrations and interactive elements to create an immersive yet user-friendly experience.",
            references: [
              { file: "moana.jpeg", alt: "Moana landing page with illustrated waves and a sailing canoe", width: 927, height: 521 },
              { file: "frozen.jpeg", alt: "Frozen musical landing page with an aurora above an icy landscape", width: 929, height: 523 },
            ],
          },
          {
            title: "Task 03- Cinema Reimagined",
            description: "Design an original promotional poster for a movie of your choice. Reimagine its visual identity through your own creative interpretation while capturing the film’s central theme, genre and atmosphere.",
            focus: "Focus on composition, typography, colour grading and visual storytelling. Avoid directly replicating an existing movie poster.",
            references: [
              { file: "pursuit-of-happyness.jpeg", alt: "The Pursuit of Happyness poster showing a father and son", width: 482, height: 682 },
              { file: "perks-of-being-a-wallflower.jpeg", alt: "The Perks of Being a Wallflower poster with the line We Are Infinite", width: 484, height: 684 },
              { file: "pretty-woman.jpeg", alt: "Pretty Woman poster with a sepia photo collage and vertical title", width: 736, height: 952 },
              { file: "kill-bill.jpeg", alt: "Kill Bill poster with a yellow and red film collage", width: 493, height: 701 },
            ],
          },
        ],
        resources: [],
      },
      {
        id: "video",
        label: "Video Editing",
        title: "Tasks- Video Editing",
        summary: "",
        highlights: [],
        tasks: [
          {
            title: "Task 01- Recut the Reel: A Movie or Sitcom Edit",
            description: "Create an engaging video edit using footage from a movie or sitcom of your choice. You may explore a character’s journey, highlight memorable moments, recreate a particular mood or develop an entirely new narrative using existing footage.",
            focus: "Focus on pacing, transitions, audio synchronisation, colour grading and storytelling to deliver a cohesive viewing experience.",
          },
          {
            title: "Task 02- Pitch It in Pixels",
            description: "Create a promotional video for a product of your choice. Develop a creative concept that captures the viewer’s attention, highlights the product’s unique features and communicates its value to the intended audience.",
            focus: "Experiment with motion graphics, sound design, typography, transitions and creative editing techniques to produce a compelling advertisement.",
          },
        ],
        resources: [],
      },
    ],
    notesPlaceholder: "Share your visual direction, typography choices, prototype starting frame, or editing software used.",
  },

  management: {
    id: "management",
    name: "Management",
    shortLabel: "MGMT",
    parentDomain: "MANAGEMENT",
    ink: "#FF5A1F",
    inkSoft: "#FFEBE3",
    inkDark: "#B83507",
    route: "/round-2/management",
    deviceName: "Swivel Press-Kit USB Drive",
    deviceSerial: "CS-USB-2027-03",
    deviceCode: "MGMT_R2_GD.KIT",
    deviceSpec: "PNM · EVENTS · GD",
    headline: "Management Round 2",
    subtitle: "Flip open the drive for group discussion details, then book your slot on Calendly.",
    taskFileLabel: "MGMT_R2_GD_BRIEF",
    taskPdfUrl: null,
    taskExternalUrl: null,
    externalCalendlyUrl: MANAGEMENT_CALENDLY_URL,
    tracks: [
      {
        id: "pnm",
        label: "PnM",
        title: "Publicity & Marketing (Group Discussion)",
        summary:
          "Management Round 2 for PnM is a live group discussion. Book one slot on Calendly and come ready to discuss outreach ideas, campaign angles, social strategy, and how you bring students to IEEE-CS events.",
        highlights: [
          "Applies to PnM applicants cleared from Round 1",
          "Live group discussion covering publicity, content, and outreach",
          "Book your preferred date and time directly on Calendly",
          "Exact venue or meeting link is confirmed in your Calendly invite",
        ],
        resources: [],
      },
      {
        id: "events",
        label: "Events",
        title: "Events & Operations (Group Discussion)",
        summary:
          "Management Round 2 for Events is a live group discussion. Book one slot on Calendly and come ready to talk planning, logistics, crisis handling, sponsorship coordination, and running workshops or hackathons smoothly.",
        highlights: [
          "Applies to Events applicants cleared from Round 1",
          "Live group discussion covering event planning, logistics, and hosting",
          "Book your preferred date and time directly on Calendly",
          "Exact venue or meeting link is confirmed in your Calendly invite",
        ],
        resources: [],
      },
    ],
    notesPlaceholder: "",
  },
};

export const ROUND2_DOMAIN_LIST: readonly Round2DomainConfig[] = [
  ROUND2_DOMAINS.tech,
  ROUND2_DOMAINS.design,
  ROUND2_DOMAINS.management,
];
