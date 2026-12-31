"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const tasks: readonly {
  title: string;
  description: ReactNode;
  sections: readonly { title: string; intro?: string; items: readonly ReactNode[] }[];
}[] = [
  {
    title: "Task 1: UI/UX Redesign & Frontend Flow",
    description: "Pick an app you actually use and find frustrating. Redesign one important journey in it, then build that journey as a working frontend. Changing the colours is lazy. Cutting a six-tap task down to two, and showing why it works, is perfect.",
    sections: [
      {
        title: "Ideas to get you started",
        intro: "Pick from these or invent your own.",
        items: [
          <><strong>College portal:</strong> checking attendance, marks or the timetable.</>,
          <><strong>Train booking:</strong> going from search to a confirmed ticket.</>,
          <><strong>Food delivery:</strong> a group order where everyone adds their own items.</>,
          <><strong>Banking:</strong> finding one old transaction.</>,
          <><strong>Mess or canteen:</strong> seeing today’s menu and giving feedback.</>,
        ],
      },
      {
        title: "Level 0: The Redesign (Mandatory)",
        items: [
          <>Screenshots of the current journey, with at least <strong>3 specific problems</strong> marked on them</>,
          "A user flow diagram of the journey, before and after",
          <>High-fidelity designs of at least <strong>4 connected screens</strong>, made in Figma or a similar tool</>,
          "One or two lines per problem on how your design fixes it",
          "Build those screens as a mobile app, with working navigation from start to finish",
          "Match your designs closely, using mock data (no backend needed)",
        ],
      },
      {
        title: "Level 1: The Real World",
        items: [
          "Loading, empty and error states for the main screens",
          "Light and dark mode, and a layout that holds up on small and large phones",
          "Readable contrast, comfortable tap targets and support for larger text",
        ],
      },
      {
        title: "Brownie Points",
        items: [
          "Race mode: build a rough copy of the old journey next to yours, give both the same goal, and have the app count the taps and seconds each one takes",
        ],
      },
    ],
  },
  {
    title: "Task 2: Easter Egg Hunt",
    description: "Build a small, normal-looking app with secrets hidden inside it. Someone using it casually should notice nothing odd. Someone curious should be rewarded. A random popup on the home screen is lazy. A calculator that quietly rains digits when you type 31415 is perfect.",
    sections: [
      {
        title: "What makes an egg tasteful",
        items: [
          <><strong>Hidden, but fair:</strong> there is a small clue, so a curious user could find it without reading your code</>,
          <><strong>Never in the way:</strong> the app works normally, and an egg never blocks a task or loses data</>,
          <><strong>Fits the app:</strong> it feels like it belongs there, not pasted on</>,
          <><strong>Kind:</strong> no jump scares, sudden loud sounds or jokes at someone’s expense</>,
        ],
      },
      {
        title: "Ideas to get you started",
        intro: "Pick from these or invent your own.",
        items: [
          <><strong>Pull to refresh:</strong> pull much further than needed and something peeks out from behind the list.</>,
          <><strong>Clock:</strong> at 11:11, the digits do something they do at no other time.</>,
          <><strong>Search bar:</strong> one particular word gets an unexpected reply.</>,
          <><strong>Empty screen:</strong> leave the illustration alone for 20 seconds and it falls asleep.</>,
          <><strong>Dark mode:</strong> switch it on and off quickly and the moon gets annoyed.</>,
        ],
      },
      {
        title: "Level 0: Hidden Eggs (Mandatory)",
        items: [
          "A simple working app of your choice (calculator, to-do list, clock, notes, etc.)",
          <>At least <strong>3 easter eggs</strong>, each found in a different way (a gesture, a typed input, a time, etc.)</>,
          "A list for the judges of where each egg is and how to trigger it",
        ],
      },
      {
        title: "Level 1: The Trail",
        items: [
          "Each egg gives a subtle clue to the next one",
          "Finding them all unlocks a secret screen",
        ],
      },
      {
        title: "Level 2: The Collection",
        items: [
          "A collection page, itself hidden until the first egg is found, with found eggs shown and the rest as silhouettes",
          "Progress is saved when the app is closed, with an option to reset the hunt",
        ],
      },
      {
        title: "Brownie Points",
        items: [
          "An egg that takes two people: each phone shows only half of the secret, and it makes sense only when the two are put side by side. It should work without a backend",
        ],
      },
    ],
  },
  {
    title: "Task 3: Build An App",
    description: <>Design and develop <strong>any one</strong> of these mobile apps. Saving data on the device is fine, and a backend is optional. Finish the main features before starting the bonus.</>,
    sections: [
      {
        title: "1) Word Game (Wordle-style)",
        items: [
          "Guess a 5 letter word in 6 tries, with green, yellow and grey tile feedback",
          "On screen keyboard that shows letters already used",
          "Win and lose screens, with a new word each day or on demand",
          "Stats: games played, win %, current streak and a guess distribution chart",
          "Smooth tile flip animations",
          "Handles repeated letters correctly, and rejects guesses that aren’t real words",
          <><strong>Bonus:</strong> a coach after each game that replays every guess and shows how many words were still possible after it, and which guess helped the most</>,
        ],
      },
      {
        title: "2) Digital Year Planner",
        items: [
          <><strong>Daily:</strong> a day page with time slots, top 3 priorities, notes and mood</>,
          <><strong>Monthly:</strong> set 2-3 goals for the month and tick them off</>,
          <><strong>Yearly:</strong> a year view of all 12 months, yearly goals, and a Year in Pixels grid where each day is coloured by mood</>,
          "Search past entries",
          "Stats such as monthly mood trend and goals completed",
          <><strong>Bonus:</strong> let the Year in Pixels grid find patterns, such as “you finished your top 3 on most of your happy days”. Tapping a pattern highlights those days, and the app says so when there isn’t enough data yet</>,
        ],
      },
      {
        title: "3) Event Booking App",
        items: [
          "List of events (club events, workshops, fests) with date, venue and seats left",
          "Register for an event and get a ticket with a QR code",
          "“My Tickets” screen with upcoming and past events",
          "Seats left update after registration",
          "Registration closes when an event is full, and nobody can register for the same event twice",
          <><strong>Bonus:</strong> a waitlist for full events. When someone cancels, their QR code stops working and the next person gets a limited time to claim the seat. Add a way to switch between sample users so you can demo it</>,
        ],
      },
      {
        title: "4) Focus Garden",
        items: [
          "Pomodoro timer with start, pause and reset, and custom focus and break lengths",
          "A plant grows through 4 stages (seed, sprout, small plant, full plant) as the timer runs",
          "Each completed session adds a plant to your Garden screen",
          "Tag sessions by subject and show total focus time per day",
        ],
      },
    ],
  },
];

const pageButton =
  "min-h-11 min-w-11 cursor-pointer border-2 border-[#38229E] bg-[#FAF6F3] px-3 font-display font-bold text-[#38229E] hover:bg-[#EAE6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38229E] disabled:cursor-default disabled:border-[#111111]/30 disabled:text-[#111111]/60 disabled:hover:bg-[#FAF6F3]";

export function AppTaskBrief() {
  const [selectedPage, setSelectedPage] = useState<number | null>(null);
  const page = selectedPage ?? 0;
  const task = tasks[page];
  const pageStart = useRef<HTMLDivElement>(null);
  const taskHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (selectedPage === null) return;
    taskHeading.current?.focus({ preventScroll: true });
    pageStart.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [selectedPage]);

  const pagination = (
    <nav aria-label="App task pages" className="flex flex-wrap items-center gap-2">
      <button type="button" className={pageButton} disabled={page === 0} onClick={() => setSelectedPage(page - 1)}>
        Previous
      </button>
      {tasks.map(({ title }, index) => (
        <button
          key={title}
          type="button"
          aria-label={`Page ${index + 1}`}
          aria-current={page === index ? "page" : undefined}
          className={`${pageButton} aria-[current=page]:bg-[#38229E] aria-[current=page]:text-white aria-[current=page]:hover:bg-[#38229E]`}
          onClick={() => { if (page !== index) setSelectedPage(index); }}
        >
          {index + 1}
        </button>
      ))}
      <button type="button" className={pageButton} disabled={page === tasks.length - 1} onClick={() => setSelectedPage(page + 1)}>
        Next
      </button>
    </nav>
  );

  return (
    <div ref={pageStart} className="mt-8 max-w-[70ch] scroll-mt-[calc(var(--navbar-height)_+_1rem)] space-y-10 text-base leading-relaxed text-[#111111] sm:space-y-12 sm:text-lg">
      {pagination}
      <section className="border-t-2 border-solid border-[#38229E] pt-6 sm:pt-8">
        <h4
          ref={taskHeading}
          tabIndex={-1}
          className="text-balance font-display text-2xl font-extrabold leading-tight sm:text-3xl"
        >
          {task.title}
        </h4>
        <p className="mt-3">{task.description}</p>
        {task.sections.map(({ title, intro, items }) => (
          <div key={title} className="mt-6">
            <h5 className="font-display text-lg font-bold leading-snug sm:text-xl">{title}</h5>
            {intro && <p className="mt-1">{intro}</p>}
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </div>
        ))}
      </section>
      {pagination}
    </div>
  );
}
