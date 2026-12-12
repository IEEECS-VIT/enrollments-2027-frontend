"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { FolderStage } from "@/components/common";
import { ASSETS, FOLDER_HOTSPOTS, SITE_META } from "@/lib/siteConfig";

gsap.registerPlugin(useGSAP);

export function HeroStage() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const underlines = gsap.utils.toArray<HTMLElement>(
          "a > span[aria-hidden]",
        );

        // The underline's CSS hover transition would lag behind the tween,
        // so switch it off for the intro.
        gsap.set(underlines, { transition: "none" });

        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          // The folder artwork rises and settles into place.
          .from("img", { y: 60, scale: 0.96, opacity: 0, duration: 1 })
          // Each folder tab underlines in turn to hint that it is clickable.
          // Tailwind 4 drives scale-x through --tw-scale-x, so tween that.
          .to(
            underlines,
            { "--tw-scale-x": "100%", duration: 0.35, stagger: 0.08 },
            "-=0.3",
          )
          .to(underlines, {
            "--tw-scale-x": "0%",
            transformOrigin: "right center",
            duration: 0.35,
            stagger: 0.08,
          }, "-=0.2")
          // Then hand control back to the CSS hover effect.
          .set(underlines, { clearProps: "--tw-scale-x,transformOrigin,transition" });
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="flex flex-1 flex-col">
      <FolderStage
        imageSrc={ASSETS.LANDING_HERO}
        imageAlt={SITE_META.BRAND_NAME}
        ariaLabel="IEEE-CS VIT Vellore Interactive Landing Stage"
        hotspots={FOLDER_HOTSPOTS}
      />
    </div>
  );
}
