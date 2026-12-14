import type { CHIPS } from "@/lib/subdomains";

export type Domain = (typeof CHIPS)[number];
export type Question = { prompt: string; options?: string[]; seconds: number };

export const questions: Record<Domain["id"], Question[]> = {
  tech: [
    { seconds: 32, prompt: "Which data structure follows the First In, First Out (FIFO) principle?", options: ["Stack", "Queue", "Binary tree", "Hash map"] },
    { seconds: 35, prompt: "Which HTTP status code means a resource was not found?", options: ["200", "301", "404", "500"] },
    { seconds: 45, prompt: "What happens when you enter a website address in your browser? Describe two steps." },
    { seconds: 40, prompt: "Which Git command shows changes in your working tree that you haven’t staged?", options: ["git log", "git fetch", "git diff", "git add"] },
    { seconds: 45, prompt: "An enrollment form sometimes creates duplicate entries. How would you investigate the problem?" },
  ],
  design: [
    { seconds: 32, prompt: "Which change makes light gray text easier to read on a white background?", options: ["Reduce the font size", "Darken the text", "Add a thin outline to the page", "Reduce the line spacing"] },
    { seconds: 35, prompt: "Which tool would you use to plan the sequence of shots in a video?", options: ["Color palette", "Type scale", "Storyboard", "Grid system"] },
    { seconds: 45, prompt: "How would you show that a file is uploading on a slow connection?" },
    { seconds: 40, prompt: "Which cue makes a form error clear without relying on color?", options: ["A red border", "A pink background", "A darker label", "A message explaining how to fix it"] },
    { seconds: 45, prompt: "Describe one change you would make to improve the enrollment experience on a phone. Why?" },
  ],
  management: [
    { seconds: 32, prompt: "Two speakers need the same room at the same time. What should you do first?", options: ["Cancel both talks", "Check availability with both speakers", "Print the schedule", "Close registration"] },
    { seconds: 35, prompt: "Which metric tells you what share of registered students attended?", options: ["Total impressions", "Number of signups", "Check-ins divided by signups", "Total link clicks"] },
    { seconds: 45, prompt: "Write a short announcement moving a workshop from Room 101 to Room 205 at 4 pm today." },
    { seconds: 40, prompt: "What should a volunteer handover include?", options: ["Only completed tasks", "Open tasks, owners and deadlines", "Only the event poster", "Last year’s attendance"] },
    { seconds: 45, prompt: "Your venue loses power ten minutes before a talk. How would you coordinate the team and inform attendees?" },
  ],
};