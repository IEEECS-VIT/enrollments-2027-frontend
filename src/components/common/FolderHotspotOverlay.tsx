import Link from "next/link";
import type { FolderHotspot } from "@/types/navigation";

interface FolderHotspotOverlayProps {
  hotspot: FolderHotspot;
}

export function FolderHotspotOverlay({ hotspot }: FolderHotspotOverlayProps) {
  return (
    <Link
      href={hotspot.href}
      aria-label={hotspot.ariaLabel}
      title={hotspot.label}
      style={hotspot.bounds}
      className="group absolute block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
    >
      <span className="sr-only">{hotspot.label}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-[#111111] transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
    </Link>
  );
}
