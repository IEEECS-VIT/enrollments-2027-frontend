"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const pageButton =
  "min-h-11 min-w-11 cursor-pointer border-2 border-[#38229E] bg-[#FAF6F3] px-3 font-display font-bold text-[#38229E] hover:bg-[#EAE6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38229E] disabled:cursor-default disabled:border-[#111111]/30 disabled:text-[#111111]/60 disabled:hover:bg-[#FAF6F3]";

export function TaskBriefPager({
  tasks,
  navigationLabel,
  intro,
  showStepButtons = true,
}: {
  tasks: readonly { title: string; label?: string; content: ReactNode }[];
  navigationLabel: string;
  intro?: ReactNode;
  showStepButtons?: boolean;
}) {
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
    <nav aria-label={navigationLabel} className="flex flex-wrap items-center gap-2">
      {showStepButtons && (
        <button type="button" className={pageButton} disabled={page === 0} onClick={() => setSelectedPage(page - 1)}>
          Previous
        </button>
      )}
      {tasks.map(({ title, label }, index) => (
        <button
          key={title}
          type="button"
          aria-label={label ?? `Page ${index + 1}`}
          aria-current={page === index ? "page" : undefined}
          className={`${pageButton} aria-[current=page]:bg-[#38229E] aria-[current=page]:text-white aria-[current=page]:hover:bg-[#38229E]`}
          onClick={() => { if (page !== index) setSelectedPage(index); }}
        >
          {label ?? index + 1}
        </button>
      ))}
      {showStepButtons && (
        <button type="button" className={pageButton} disabled={page === tasks.length - 1} onClick={() => setSelectedPage(page + 1)}>
          Next
        </button>
      )}
    </nav>
  );

  return (
    <div ref={pageStart} className="mt-8 max-w-[70ch] scroll-mt-[calc(var(--navbar-height)_+_1rem)] space-y-10 text-base leading-relaxed text-[#111111] sm:space-y-12 sm:text-lg">
      {intro}
      {tasks.length > 1 && pagination}
      <section className="border-t-2 border-solid border-[#38229E] pt-6 sm:pt-8">
        <h4
          ref={taskHeading}
          tabIndex={-1}
          className="text-balance font-display text-2xl font-extrabold leading-tight sm:text-3xl"
        >
          {task.title}
        </h4>
        {task.content}
      </section>
      {tasks.length > 1 && pagination}
    </div>
  );
}
