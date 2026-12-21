import Image from "next/image";
import Link from "next/link";
import { ASSETS, ROUTES, SITE_META } from "@/lib/siteConfig";

export function BrandLogo() {
  return (
    <Link
      href={ROUTES.HOME}
      className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
      aria-label={SITE_META.BRAND_NAME}
    >
      <Image
        src={ASSETS.BRAND_LOGO}
        alt="IEEE Computer Society"
        width={780}
        height={240}
        priority
        unoptimized
        className="h-auto w-[clamp(76px,25vw,116px)] select-none sm:w-[120px] lg:w-[140px] xl:w-[152px]"
      />
    </Link>
  );
}
