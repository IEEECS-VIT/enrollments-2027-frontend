"use client";

import Link from "next/link";
import type { Round2DomainConfig, Round2DomainId } from "@/lib/round2Config";

const DEVICE_SHORT: Record<Round2DomainId, string> = {
  tech: "HDD-01",
  design: "DISC-02",
  management: "USB-03",
};

interface MediaNavStripProps {
  bays: readonly { domain: Round2DomainConfig }[];
  active: Round2DomainId | "hub";
}

/** Drive-bay navigation strip to switch between enrolled Round 2 domain pages. */
export function MediaNavStrip({ active, bays }: MediaNavStripProps) {
  return (
    <nav aria-label="Round 2 domain bays" className="grid grid-cols-2 items-center gap-1.5 min-[380px]:flex min-[380px]:flex-wrap max-[380px]:[&>a]:justify-center">
      <Link
        href="/round-2"
        aria-current={active === "hub" ? "page" : undefined}
        className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border-2 border-[#111111] px-2.5 py-1.5 font-display text-xs font-bold tracking-wide transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
          active === "hub"
            ? "bg-[#111111] text-[#FAF6F3] shadow-[3px_3px_0_#F7DE55]"
            : "bg-[#F7F3EA] text-[#111111] hover:-translate-y-0.5 hover:bg-[#F7DE55]"
        }`}
      >
        ALL BAYS
      </Link>

      {bays.map(({ domain }) => {
        const isCurrent = active === domain.id;
        return (
          <Link
            key={domain.id}
            href={domain.route}
            aria-current={isCurrent ? "page" : undefined}
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border-2 border-[#111111] px-2.5 py-1.5 font-display text-xs font-bold tracking-wide transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
              isCurrent
                ? "text-[#FAF6F3] shadow-[3px_3px_0_#111111]"
                : "bg-[#F7F3EA] text-[#111111] hover:-translate-y-0.5"
            }`}
            style={{
              backgroundColor: isCurrent ? domain.ink : undefined,
            }}
          >
            <span
              aria-hidden="true"
              className="inline-block size-2 border border-[#111111]"
              style={{ backgroundColor: isCurrent ? "#F7DE55" : domain.ink }}
            />
            <span>{domain.shortLabel}</span>
            <span className={`hidden xl:inline ${isCurrent ? "text-[#FAF6F3]/80" : "text-[#111111]/55"}`}>
              {DEVICE_SHORT[domain.id]}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
