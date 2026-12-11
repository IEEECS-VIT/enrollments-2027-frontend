import Link from "next/link";
import type { FolderHotspot } from "@/types/navigation";

interface FolderHotspotOverlayProps {
  hotspot: FolderHotspot;
}

export function FolderHotspotOverlay({ hotspot }: FolderHotspotOverlayProps) {
  const shapeClass = hotspot.variant === "tab" ? "rounded-t-2xl" : "rounded-sm";

  return (
    <Link
      href={hotspot.href}
      aria-label={hotspot.ariaLabel}
      title={hotspot.label}
      style={hotspot.bounds}
      className={`group absolute block cursor-pointer transition-colors duration-150 hover:bg-[#F7DE55]/20 focus-visible:bg-[#F7DE55]/25 focus-visible:outline-2 focus-visible:outline-[#111111] ${shapeClass}`}
    >
      <span className="sr-only">{hotspot.label}</span>
    </Link>
  );
}
