import Image from "next/image";
import type { ReactNode } from "react";
import { HERO_STAGE_DIMENSIONS } from "@/lib/siteConfig";
import type { FolderHotspot } from "@/types/navigation";
import { FolderHotspotOverlay } from "@/components/common/FolderHotspotOverlay";

interface FolderStageProps {
  imageSrc: string;
  imageAlt: string;
  ariaLabel: string;
  hotspots: readonly FolderHotspot[];
  children?: ReactNode;
}

export function FolderStage({
  imageSrc,
  imageAlt,
  ariaLabel,
  hotspots,
  children,
}: FolderStageProps) {
  const aspectRatioValue = `${HERO_STAGE_DIMENSIONS.width} / ${HERO_STAGE_DIMENSIONS.croppedHeight}`;
  const stageWidthFormula = `min(100%, calc((100dvh - var(--navbar-height)) * ${HERO_STAGE_DIMENSIONS.width} / ${HERO_STAGE_DIMENSIONS.croppedHeight}))`;
  const imageTopOffset = `-${(HERO_STAGE_DIMENSIONS.cropTop / HERO_STAGE_DIMENSIONS.croppedHeight) * 100}%`;
  const imageHeightRatio = `${(HERO_STAGE_DIMENSIONS.height / HERO_STAGE_DIMENSIONS.croppedHeight) * 100}%`;

  return (
    <section
      aria-label={ariaLabel}
      className="flex flex-1 w-full items-center justify-center overflow-hidden bg-[#FAF6F3]"
    >
      <div
        className="relative overflow-hidden select-none"
        style={{
          width: stageWidthFormula,
          aspectRatio: aspectRatioValue,
        }}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          width={HERO_STAGE_DIMENSIONS.width}
          height={HERO_STAGE_DIMENSIONS.height}
          priority
          unoptimized
          draggable={false}
          className="pointer-events-none absolute left-0 w-full max-w-none"
          style={{
            top: imageTopOffset,
            height: imageHeightRatio,
          }}
        />

        {hotspots.map((hotspot) => (
          <FolderHotspotOverlay key={hotspot.id} hotspot={hotspot} />
        ))}

        {children}
      </div>
    </section>
  );
}
