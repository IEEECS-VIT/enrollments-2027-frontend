import Image from "next/image";
import {
  ASSETS,
  FOLDER_HOTSPOTS,
  HERO_STAGE_DIMENSIONS,
  SITE_META,
} from "@/lib/siteConfig";
import { FolderHotspotOverlay } from "@/components/landing/FolderHotspotOverlay";

export function HeroStage() {
  const aspectRatioValue = `${HERO_STAGE_DIMENSIONS.width} / ${HERO_STAGE_DIMENSIONS.croppedHeight}`;
  const stageWidthFormula = `min(100%, calc((100dvh - var(--navbar-height)) * ${HERO_STAGE_DIMENSIONS.width} / ${HERO_STAGE_DIMENSIONS.croppedHeight}))`;
  const imageTopOffset = `-${(HERO_STAGE_DIMENSIONS.cropTop / HERO_STAGE_DIMENSIONS.croppedHeight) * 100}%`;
  const imageHeightRatio = `${(HERO_STAGE_DIMENSIONS.height / HERO_STAGE_DIMENSIONS.croppedHeight) * 100}%`;

  return (
    <section
      aria-label="IEEE-CS VIT Vellore Interactive Landing Stage"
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
          src={ASSETS.LANDING_HERO}
          alt={SITE_META.BRAND_NAME}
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

        {FOLDER_HOTSPOTS.map((hotspot) => (
          <FolderHotspotOverlay key={hotspot.id} hotspot={hotspot} />
        ))}
      </div>
    </section>
  );
}
