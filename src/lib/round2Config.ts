// Configuration for all three Round 2 domain pages.
// Swap the draft task prompts, PDF URLs, Drive links, or PnM interview slots here
// before deploying; everything in /round-2/* reads from this file.

export type Round2DomainId = "tech" | "design" | "pnm";

export interface Round2TrackTask {
  id: string;
  label: string;
  title: string;
  summary: string;
  deliverables: readonly string[];
  resources: readonly { label: string; href: string; kind: "PDF" | "DRIVE" | "DOCS" | "LINK" }[];
  timeEstimate: string;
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
  deviceSize: string;
  deadlineLabel: string;
  headline: string;
  subtitle: string;
  taskFileLabel: string;
  taskPdfUrl: string | null;
  taskExternalUrl: string | null;
  tracks: readonly Round2TrackTask[];
  notesPlaceholder: string;
}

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
    deviceSize: "42.8 MB",
    deadlineLabel: "Sun, 20 Dec 2026 · 11:59 PM IST",
    headline: "Round 2 · Tech",
    subtitle: "Open the hard drive to pull your task brief, then mount your GitHub repository below.",
    taskFileLabel: "TECH_R2_BRIEF.PDF",
    // Set to a hosted PDF path (e.g. "/tasks/tech-r2.pdf" or a Drive preview URL) to embed it directly.
    taskPdfUrl: null,
    taskExternalUrl: "https://drive.google.com/",
    tracks: [
      {
        id: "web",
        label: "Web",
        title: "Interactive Study Archive Portal",
        summary:
          "Build a responsive web app that lets VIT students browse, search, and bookmark previous-year papers, course notes, and lab guides with clean keyboard navigation and zero clutter.",
        deliverables: [
          "Public GitHub repository with a clear README and setup steps",
          "Live deployment link (Vercel, Netlify, or Render) in Other Links",
          "At least one real interactive filter, bookmark, or upload flow",
          "Responsive layout tested at 375px and 1440px widths",
        ],
        resources: [
          { label: "Sample Course JSON", href: "https://drive.google.com/", kind: "DRIVE" },
          { label: "Evaluation Rubric", href: "https://docs.google.com/", kind: "DOCS" },
        ],
        timeEstimate: "48 to 72 hrs",
      },
      {
        id: "aiml",
        label: "AI / ML",
        title: "Campus Notice Triage & Summary Pipeline",
        summary:
          "Design a lightweight classifier and summarizer that sorts campus circulars into urgency buckets, extracts dates/venues, and presents evaluation metrics clearly in a notebook or minimal app.",
        deliverables: [
          "GitHub repository with reproducible scripts or Jupyter notebooks",
          "Dataset link or Colab notebook placed inside Other Links",
          "Baseline vs. final comparison with precision, recall, and error cases",
          "Short note covering failure modes and data cleaning steps",
        ],
        resources: [
          { label: "Starter Dataset Pack", href: "https://drive.google.com/", kind: "DRIVE" },
          { label: "Metric Checklist", href: "https://docs.google.com/", kind: "DOCS" },
        ],
        timeEstimate: "48 to 72 hrs",
      },
      {
        id: "cc",
        label: "CC",
        title: "Problem Set + Editorial Repository",
        summary:
          "Solve the assigned contest problems cleanly in C++, Python, or Java, and include a concise editorial explaining time complexity, edge cases, and why your approach holds up under constraints.",
        deliverables: [
          "GitHub repo organized by problem code (one source file per solution)",
          "Markdown editorial covering approach and complexity proof",
          "Optional CF/LeetCode profile link inside Other Links",
          "No obfuscated or copied templates without attribution",
        ],
        resources: [
          { label: "Contest Problem Statement", href: "https://drive.google.com/", kind: "PDF" },
          { label: "Input / Output Samples", href: "https://drive.google.com/", kind: "DRIVE" },
        ],
        timeEstimate: "24 to 48 hrs",
      },
      {
        id: "app",
        label: "App",
        title: "Offline-First Hostel & Class Companion",
        summary:
          "Build a focused mobile prototype in Flutter, React Native, or Kotlin that caches timetables, attendance targets, or mess menus locally and still feels snappy on spotty campus Wi-Fi.",
        deliverables: [
          "GitHub repository with full source code and build instructions",
          "APK Drive link or screen-recorded demo inside Other Links",
          "Working local persistence across app restarts",
          "Clean empty, loading, and error states",
        ],
        resources: [
          { label: "Wireframe Notes", href: "https://drive.google.com/", kind: "DOCS" },
          { label: "Mock Timetable CSV", href: "https://drive.google.com/", kind: "DRIVE" },
        ],
        timeEstimate: "48 to 72 hrs",
      },
    ],
    notesPlaceholder: "Mention your tech stack, test credentials (if any), what you are proud of, or known trade-offs.",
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
    deviceSize: "74 min · 300 DPI",
    deadlineLabel: "Sun, 20 Dec 2026 · 11:59 PM IST",
    headline: "Round 2 · Design",
    subtitle: "Slide open the optical cartridge for your brief, then burn your Figma link to the archive.",
    taskFileLabel: "DESIGN_R2_BRIEF.PDF",
    taskPdfUrl: null,
    taskExternalUrl: "https://drive.google.com/",
    tracks: [
      {
        id: "uiux",
        label: "UI / UX",
        title: "Redesign the Night-Before Exam Dashboard",
        summary:
          "Pick one real pain point students hit during CAT/FAT week and craft a tactile, readable web or mobile experience. Show thinking, rough sketches, typography choices, and an interactive prototype.",
        deliverables: [
          "Public Figma link set to 'Anyone with the link can view'",
          "One page of quick research notes, user flow, or sketches",
          "Cohesive visual system (color tokens, type scale, components)",
          "Working clickable prototype covering the core user journey",
        ],
        resources: [
          { label: "Brand Assets & Logo Pack", href: "https://drive.google.com/", kind: "DRIVE" },
          { label: "Design Prompt Sheet", href: "https://docs.google.com/", kind: "PDF" },
        ],
        timeEstimate: "48 to 72 hrs",
      },
      {
        id: "video",
        label: "Video Editing",
        title: "45-Second Enrollments Teaser Cut",
        summary:
          "Cut a crisp, high-energy vertical or widescreen teaser using raw chapter footage. Focus on pacing, sound design, clean motion typography, and a memorable opening hook in the first two seconds.",
        deliverables: [
          "Figma storyboard, style-frame, or title-card file linked above",
          "Final MP4 on Google Drive / YouTube / Vimeo in Other Links",
          "1080p export at 24/30/60 fps with balanced audio levels",
          "Project timeline screenshot or breakdown note in rationale",
        ],
        resources: [
          { label: "Raw Footage Folder", href: "https://drive.google.com/", kind: "DRIVE" },
          { label: "Music & SFX Stems", href: "https://drive.google.com/", kind: "DRIVE" },
        ],
        timeEstimate: "48 hrs",
      },
    ],
    notesPlaceholder: "Walk us through your visual direction, type choices, prototype entry frame, or edit software used.",
  },

  pnm: {
    id: "pnm",
    name: "PnM",
    shortLabel: "PNM",
    parentDomain: "MANAGEMENT",
    ink: "#FF5A1F",
    inkSoft: "#FFEBE3",
    inkDark: "#B83507",
    route: "/round-2/pnm",
    deviceName: "Swivel Press-Kit USB Drive",
    deviceSerial: "CS-USB-2027-03",
    deviceCode: "PNM_R2_DECK.KIT",
    deviceSize: "64 GB · EXFAT",
    deadlineLabel: "Book by Sat, 19 Dec 2026",
    headline: "Round 2 · PnM",
    subtitle: "Flip open the press-kit drive to read interview prep, then punch your own time slot below.",
    taskFileLabel: "PNM_R2_PREP_KIT.PDF",
    taskPdfUrl: null,
    taskExternalUrl: "https://drive.google.com/",
    tracks: [
      {
        id: "interview",
        label: "Interview Format",
        title: "20-Minute Conversation + Pitch Prompt",
        summary:
          "No written portal submission required for PnM Round 2. Pick a slot that fits your timetable and show up ready to talk campaigns, outreach instincts, copywriting, and how you bring a campus crowd to an event.",
        deliverables: [
          "15 min conversation on past work, ideas, and chapter fit",
          "5 min live prompt: pitch an event reel or sponsor DM angle",
          "Optional Drive/Notion portfolio link pasted in the booking card",
          "Arrive 5 minutes early (or join the Meet link before start time)",
        ],
        resources: [
          { label: "Past Campaign Deck", href: "https://drive.google.com/", kind: "DRIVE" },
          { label: "Chapter Press Kit", href: "https://docs.google.com/", kind: "PDF" },
        ],
        timeEstimate: "20 min live slot",
      },
      {
        id: "prep",
        label: "What to Bring",
        title: "Ideas > Fancy Jargon",
        summary:
          "Bring one campus reel, poster, caption, or event campaign you noticed recently (good or bad) and explain how you would sharpen it for IEEE-CS VIT Vellore.",
        deliverables: [
          "One campaign breakdown you can explain in 90 seconds",
          "Clear idea of whether you lean toward Publicity, Content, or Media",
          "Your honest availability for weekly core team syncs",
        ],
        resources: [
          { label: "IEEE-CS Brand Reference", href: "https://drive.google.com/", kind: "LINK" },
        ],
        timeEstimate: "10 min prep",
      },
    ],
    notesPlaceholder: "Optional: drop a reel, caption doc, sponsorship pitch, or anything you want the panel to see first.",
  },
};

export const ROUND2_DOMAIN_LIST: readonly Round2DomainConfig[] = [
  ROUND2_DOMAINS.tech,
  ROUND2_DOMAINS.design,
  ROUND2_DOMAINS.pnm,
];

export const PNM_SCHEDULER_CONFIG = {
  hostLabel: "PnM Core Panel · IEEE-CS VIT",
  durationMinutes: 20,
  locationInPerson: "SJT 414 · Cabin Desk B",
  locationOnline: "Google Meet (link sent on confirmation)",
  // Optional: wire a live Calendly URL here if the chapter ever wants an external fallback link.
  externalCalendlyUrl: null as string | null,
  bookingWindowDays: 18,
  defaultTimezone: "IST (UTC+5:30)",
  slotTimes: [
    "10:00",
    "10:30",
    "11:00",
    "11:30",
    "14:00",
    "14:30",
    "15:00",
    "16:00",
    "16:30",
    "17:30",
    "18:00",
    "19:00",
  ] as readonly string[],
} as const;
