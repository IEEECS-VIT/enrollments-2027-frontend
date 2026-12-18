"use client";

import Link from "next/link";
import { ROUND2_DOMAIN_LIST, type Round2DomainId } from "@/lib/round2Config";

const DEVICE_SHORT: Record<Round2DomainId, string> = {
  tech: "HDD-01",
  design: "DISC-02",
  pnm: "USB-03",
};

interface MediaNavStripProps {
  active: Round2DomainId | "hub";
}

/** Physical drive-bay index strip letting applicants jump between all three Round 2 pages. */
export function MediaNavStrip({ active }: MediaNavStripProps) {
  return (
    <nav aria-label="Round 2 domain bays" className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
      <Link
        href="/round-2"
        aria-current={active === "hub" ? "page" : undefined}
        className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border-2 border-[#111111] px-2.5 py-1.5 font-chip text-[10px] tracking-[0.12em] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
          active === "hub"
            ? "bg-[#111111] text-[#FAF6F3] shadow-[3px_3px_0_#F7DE55]"
            : "bg-[#F7F3EA] text-[#111111] hover:-translate-y-0.5 hover:bg-[#F7DE55]"
        }`}
      >
        ALL BAYS
      </Link>

      {ROUND2_DOMAIN_LIST.map((domain) => {
        const isCurrent = active === domain.id;
        return (
          <Link
            key={domain.id}
            href={domain.route}
            aria-current={isCurrent ? "page" : undefined}
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border-2 border-[#111111] px-2.5 py-1.5 font-chip text-[10px] tracking-[0.12em] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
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
