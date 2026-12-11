import Image from "next/image";
import Link from "next/link";
import { ASSETS, ROUTES, SITE_META } from "@/lib/siteConfig";
import { IeeeDiamondIcon } from "@/components/common/Icons";

export function BrandLogo() {
  return (
    <Link
      href={ROUTES.HOME}
      className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
      aria-label={SITE_META.BRAND_NAME}
    >
      <IeeeDiamondIcon className="h-8 w-8 lg:h-9 lg:w-9 shrink-0 text-[#111111]" />
      <Image
        src={ASSETS.BRAND_WORDMARK}
        alt={SITE_META.BRAND_NAME}
        width={149}
        height={70}
        priority
        className="h-8 w-auto lg:h-9 select-none"
      />
    </Link>
  );
}
