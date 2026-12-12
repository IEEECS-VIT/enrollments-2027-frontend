"use client";

import Image from "next/image";
import { useState } from "react";
import type { KeyboardEvent } from "react";
import { DOMAINS, DOMAINS_ASSETS, DOMAINS_STAGE } from "@/lib/siteConfig";

const { width: W, height: H, card, tab } = DOMAINS_STAGE;

function pct(rect: { x: number; y: number; width: number; height: number }) {
  return {
    left: `${(rect.x / W) * 100}%`,
    top: `${(rect.y / H) * 100}%`,
    width: `${(rect.width / W) * 100}%`,
    height: `${(rect.height / H) * 100}%`,
  };
}

export function DomainsStage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = DOMAINS[activeIndex];

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (activeIndex + step + DOMAINS.length) % DOMAINS.length;
    setActiveIndex(next);
    document.getElementById(`domain-tab-${DOMAINS[next].id}`)?.focus();
  };

  return (
    <section
      aria-label="Domains"
      className="flex flex-1 w-full items-center justify-center overflow-hidden bg-[#F8F4F3]"
    >
      <div
        className="relative select-none"
        style={{
          width: `min(100%, calc((100dvh - var(--navbar-height)) * ${W} / ${H}))`,
          aspectRatio: `${W} / ${H}`,
          containerType: "inline-size",
        }}
      >
        <Image
          src={DOMAINS_ASSETS.FOLDER}
          alt=""
          width={W}
          height={H}
          priority
          unoptimized
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        <h1
          className="absolute flex items-center justify-center font-bold tracking-[0.2em] text-[#111111]"
          style={{ ...pct(tab), fontSize: "2.2cqi" }}
        >
          DOMAINS
        </h1>

        <div
          className="absolute flex flex-col"
          style={{ ...pct(card), padding: "2.4cqi 3cqi" }}
        >
          <div
            role="tablist"
            aria-label="Choose a domain"
            className="flex border-b border-[#111111]"
            style={{ gap: "1cqi" }}
          >
            {DOMAINS.map((domain, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={domain.id}
                  id={`domain-tab-${domain.id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls="domain-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveIndex(index)}
                  onKeyDown={onTabKey}
                  className={`-mb-px rounded-t-[0.8cqi] border border-[#111111] font-semibold tracking-[0.15em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                    selected
                      ? "border-b-[#F8F4F3] bg-[#F8F4F3] text-[#111111]"
                      : "bg-[#111111] text-[#F8F4F3] hover:bg-[#333333]"
                  }`}
                  style={{ fontSize: "1.2cqi", padding: "0.7cqi 2cqi" }}
                >
                  {domain.label}
                </button>
              );
            })}
          </div>

          <div
            id="domain-panel"
            role="tabpanel"
            aria-labelledby={`domain-tab-${active.id}`}
            key={active.id}
            className="flex flex-1 animate-[domainFade_250ms_ease-out]"
            style={{ gap: "3cqi", paddingTop: "2.4cqi" }}
          >
            <div className="flex flex-1 flex-col" style={{ gap: "1.2cqi" }}>
              <p className="font-bold leading-none" style={{ fontSize: "4.4cqi" }}>
                {active.label}
              </p>
              <p className="italic" style={{ fontSize: "1.6cqi" }}>
                {active.tagline}
              </p>
              <p className="max-w-[40ch] leading-relaxed" style={{ fontSize: "1.25cqi" }}>
                {active.description}
              </p>
            </div>
            <ul
              className="flex w-[34%] flex-col border-l border-dashed border-[#111111]"
              style={{ gap: "0.9cqi", paddingLeft: "2.4cqi", fontSize: "1.25cqi" }}
            >
              {active.areas.map((area) => (
                <li key={area} className="flex items-center" style={{ gap: "0.8cqi" }}>
                  <span aria-hidden className="inline-block size-[0.6cqi] rotate-45 bg-[#111111]" />
                  {area}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
