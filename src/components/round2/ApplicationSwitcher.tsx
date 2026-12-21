"use client";

import type { DashboardApplication } from "@/services/round2Api";

interface ApplicationSwitcherProps {
  applications: DashboardApplication[];
  selectedAppId: string | null;
  onSelect: (id: string) => void;
  accentInk: string;
}

/** Shown only when a student holds multiple applications in the same domain (e.g. PnM and Events). */
export function ApplicationSwitcher({
  applications,
  selectedAppId,
  onSelect,
  accentInk,
}: ApplicationSwitcherProps) {
  if (applications.length <= 1) return null;

  return (
    <div
      role="group"
      aria-label="Switch application"
      className="flex flex-wrap items-center gap-2 border-2 border-[#111111] bg-[#FAF6F3] px-4 py-2.5 shadow-[4px_4px_0_#111111]"
    >
      <span className="font-display text-xs font-bold tracking-wide text-[#111111]/70">
        SELECT APPLICATION:
      </span>
      {applications.map((app) => {
        const active = app.id === selectedAppId;
        return (
          <button
            key={app.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(app.id)}
            className={`cursor-pointer border-2 border-[#111111] px-3 py-1 font-display text-xs font-bold tracking-wide transition-transform ${
              active
                ? "-translate-y-0.5 text-[#FAF6F3] shadow-[2px_2px_0_#111111]"
                : "bg-[#EEE6D8] text-[#111111] hover:bg-[#F7DE55]"
            }`}
            style={{ backgroundColor: active ? accentInk : undefined }}
          >
            {app.domain_code} / {app.subdomain_code}
          </button>
        );
      })}
    </div>
  );
}
