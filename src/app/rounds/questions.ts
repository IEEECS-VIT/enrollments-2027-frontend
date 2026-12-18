import type { CHIPS } from "@/lib/subdomains";

export type Domain = (typeof CHIPS)[number];
type Code = Domain["subs"][number]["id"];

type Prompt = {
  prompt: string;
  options?: Record<string, string>;
  image?: string;
  image_alt?: string;
} & ({ timed: true; time_seconds: number } | { timed: false; time_seconds?: null });

export type Question = Prompt & { subdomain_code: Code };

function sample(subdomain_code: Code, prompts: Prompt[]): Question[] {
  return prompts.map(prompt => ({ ...prompt, subdomain_code }));
}

export const questions: Record<Code, Question[]> = {
  web: sample("web", [
    { timed: true, time_seconds: 35, prompt: "Which HTTP status code means a resource was not found?", options: { A: "200", B: "301", C: "404", D: "500" } },
    { timed: false, prompt: "What happens when you enter a website address in your browser? Describe two steps." },
    { timed: true, time_seconds: 40, prompt: "Which HTML element submits a form when clicked by default?", options: { A: "<label>", B: "<button>", C: "<div>", D: "<span>" } },
    { timed: true, time_seconds: 45, prompt: "Which CSS property controls spacing inside a border?", options: { A: "margin", B: "gap", C: "padding", D: "outline" } },
    { timed: false, prompt: "An enrollment form sometimes creates duplicate entries. How would you investigate the problem?" },
  ]),
  aiml: sample("aiml", [
    { timed: true, time_seconds: 30, prompt: "Which task predicts a continuous value?", options: { A: "Classification", B: "Regression", C: "Clustering" } },
    { timed: false, prompt: "Why keep a test set separate from training data?" },
    { timed: true, time_seconds: 40, prompt: "Which metric measures the fraction of actual positives detected?", options: { A: "Precision", B: "Recall", C: "Accuracy" } },
    { timed: true, time_seconds: 45, prompt: "Training loss falls while validation loss rises. What might this indicate?", options: { A: "Overfitting", B: "Underfitting", C: "Perfect generalization" } },
    { timed: false, prompt: "How would you evaluate a classifier if only 1% of examples are positive?" },
  ]),
  cc: sample("cc", [
    { timed: true, time_seconds: 32, prompt: "Which data structure follows the First In, First Out (FIFO) principle?", options: { A: "Stack", B: "Queue", C: "Binary tree", D: "Hash map" } },
    { timed: false, prompt: "How would you check whether two strings are anagrams?" },
    { timed: true, time_seconds: 40, prompt: "What is the worst-case time complexity of binary search on a sorted array?", options: { A: "O(1)", B: "O(log n)", C: "O(n)" } },
    { timed: true, time_seconds: 45, prompt: "Which traversal finds shortest paths in an unweighted graph?", options: { A: "Depth-first", B: "Breadth-first", C: "In-order" } },
    { timed: false, prompt: "Describe an efficient way to find the first repeated value in an array." },
  ]),
  app: sample("app", [
    { timed: true, time_seconds: 32, prompt: "Which file declares Android app permissions?", options: { A: "AndroidManifest.xml", B: "strings.xml", C: "colors.xml" } },
    { timed: false, prompt: "How would you keep a draft when a phone rotates?" },
    { timed: true, time_seconds: 40, prompt: "Which gesture commonly refreshes a mobile feed?", options: { A: "Pinch", B: "Pull down", C: "Long press" } },
    { timed: true, time_seconds: 45, prompt: "Which task should run off the UI thread?", options: { A: "Updating a label", B: "Setting focus", C: "Compressing a large video" } },
    { timed: false, prompt: "How would you handle a mobile upload interrupted by a lost connection?" },
  ]),
  uiux: sample("uiux", [
    { timed: false, prompt: "Which button has stronger text contrast? Explain why.", image: "/rounds/contrast.svg", image_alt: "Button A has light gray text on white. Button B has dark navy text on white." },
    { timed: true, time_seconds: 35, prompt: "Which tool helps test a navigation flow before development?", options: { A: "Clickable prototype", B: "Color palette", C: "Type scale" } },
    { timed: false, prompt: "How would you show that a file is uploading on a slow connection?" },
    { timed: true, time_seconds: 40, prompt: "Which cue makes a form error clear without relying on color?", options: { A: "A red border", B: "A pink background", C: "A darker label", D: "A message explaining how to fix it" } },
    { timed: false, prompt: "Describe one change you would make to improve enrollment on a phone. Why?" },
  ]),
  video: sample("video", [
    { timed: true, time_seconds: 35, prompt: "Which tool would you use to plan the sequence of shots in a video?", options: { A: "Color palette", B: "Type scale", C: "Storyboard", D: "Grid system" } },
    { timed: false, prompt: "How would you edit a two-minute talk into a 15-second teaser?" },
    { timed: true, time_seconds: 40, prompt: "Which aspect ratio is vertical?", options: { A: "16:9", B: "9:16", C: "1:1" } },
    { timed: true, time_seconds: 45, prompt: "How many frames are in two seconds at 24 fps?", options: { A: "12", B: "24", C: "48" } },
    { timed: false, prompt: "How would you make an interview easy to follow with the sound off?" },
  ]),
  pnm: sample("pnm", [
    { timed: true, time_seconds: 32, prompt: "Which call to action directly encourages workshop signups?", options: { A: "Like this post", B: "Register now", C: "Follow us" } },
    { timed: false, prompt: "Write a short announcement moving a workshop from Room 101 to Room 205 at 4 pm today." },
    { timed: true, time_seconds: 40, prompt: "Which metric counts unique viewers of a post?", options: { A: "Impressions", B: "Reach", C: "Clicks" } },
    { timed: true, time_seconds: 45, prompt: "What helps attribute registrations to a specific campaign?", options: { A: "A tagged link", B: "A larger headline", C: "A new logo" } },
    { timed: false, prompt: "How would you promote a beginner coding workshop to students outside engineering?" },
  ]),
  events: sample("events", [
    { timed: true, time_seconds: 32, prompt: "Two speakers need the same room at the same time. What should you do first?", options: { A: "Cancel both talks", B: "Check availability with both speakers", C: "Print the schedule", D: "Close registration" } },
    { timed: true, time_seconds: 35, prompt: "Which metric tells you what share of registered students attended?", options: { A: "Total impressions", B: "Number of signups", C: "Check-ins divided by signups", D: "Total link clicks" } },
    { timed: false, prompt: "How would you reduce queues at workshop check-in?" },
    { timed: true, time_seconds: 40, prompt: "What should a volunteer handover include?", options: { A: "Only completed tasks", B: "Open tasks, owners and deadlines", C: "Only the event poster" } },
    { timed: false, prompt: "Your venue loses power ten minutes before a talk. How would you coordinate the team and inform attendees?" },
  ]),
};
