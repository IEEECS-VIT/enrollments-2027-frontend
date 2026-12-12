import { FolderStage } from "@/components/common";
import { LoginFormCard } from "@/components/login/LoginFormCard";
import { ASSETS, LOGIN_HOTSPOTS, SITE_META } from "@/lib/siteConfig";

export function LoginStage() {
  return (
    <FolderStage
      imageSrc={ASSETS.LOGIN_HERO}
      imageAlt={`${SITE_META.BRAND_NAME} Login`}
      ariaLabel="IEEE-CS VIT Vellore Login Stage"
      hotspots={LOGIN_HOTSPOTS}
    >
      <LoginFormCard />
    </FolderStage>
  );
}
