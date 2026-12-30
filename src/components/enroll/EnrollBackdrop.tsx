"use client";

import dynamic from "next/dynamic";

const Backdrop = dynamic(() => import("@/components/domains/DomainsBackdrop"), { ssr: false });

export function EnrollBackdrop({ subtle = false }: { subtle?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-[calc(-1*var(--navbar-height))] bg-[#eee6d8]">
      <div className={`absolute inset-0 ${subtle ? "opacity-10 md:opacity-20" : "opacity-55"}`}><Backdrop /></div>
    </div>
  );
}
