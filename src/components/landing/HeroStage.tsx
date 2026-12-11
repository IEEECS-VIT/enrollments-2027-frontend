import { FolderStage } from "@/components/common";
import { ASSETS, FOLDER_HOTSPOTS, SITE_META } from "@/lib/siteConfig";

export function HeroStage() {
  return (
    <FolderStage
      imageSrc={ASSETS.LANDING_HERO}
      imageAlt={SITE_META.BRAND_NAME}
      ariaLabel="IEEE-CS VIT Vellore Interactive Landing Stage"
      hotspots={FOLDER_HOTSPOTS}
    />
  );
}
