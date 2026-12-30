import Link from "next/link";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import { ROUTES } from "@/lib/siteConfig";

export default function NotFound() {
  return (
    <section data-not-found className="grid min-h-[calc(100dvh-var(--navbar-height))] flex-1 place-items-center bg-[#EEE6D8] px-6 pt-8 pb-40 sm:px-10 lg:px-16">
      <div className="grid w-full max-w-5xl items-center gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] md:gap-12 lg:gap-16">
        <div aria-hidden="true" className="relative mx-auto w-[min(52vw,12rem)] md:w-full md:max-w-[25rem]">
          <MarkerDoodle kind="burst" weight={3} className="absolute -left-5 -top-3 w-9 md:-left-7 md:w-16" />
          <svg viewBox="0 0 300 310" className="block w-full -rotate-[9deg]" focusable="false">
            <path d="M5 10 L14 4 H258 L295 37 V305 H5 Z" fill="#222222" stroke="#111111" strokeWidth="7" />
            <path d="M14 296 H286 V44" fill="none" stroke="#515151" strokeWidth="4" />
            <path d="M54 5 H245 V110 H54 Z" fill="#AEB9C6" stroke="#515151" strokeWidth="4" />
            <path d="M58 20 H240 M58 30 H240 M58 40 H240 M58 50 H240 M58 60 H240 M58 70 H240 M58 80 H240 M58 90 H240 M58 100 H240" stroke="#D3DAE1" strokeWidth="1.5" />
            <rect x="175" y="15" width="35" height="85" rx="2" fill="#22252B" />
            <path d="M262 53 H276 V66 H262 Z" fill="#111111" />
            <rect x="30" y="135" width="244" height="146" rx="5" fill="#F7F1E3" />
            <path d="M36 162 H268 M36 192 H268 M36 222 H268 M36 252 H268" stroke="#AEB9C6" strokeWidth="1.25" />
            <text x="150" y="219" textAnchor="middle" className="fill-[#5B3DF5] font-marker text-[49px]" transform="rotate(-3 150 202)">
              ERROR!
            </text>
            <path d="M57 240 Q143 227 244 230 Q158 235 58 246 Z M100 252 Q179 238 227 239 L103 257 Z" fill="#5B3DF5" />
          </svg>
          <MarkerDoodle kind="squiggle" color="#F0388F" weight={4} className="absolute -bottom-5 left-0 h-10 w-28 md:-bottom-9 md:h-20 md:w-40" style={{ transform: "scaleX(1.6)", transformOrigin: "left" }} />
        </div>

        <div className="min-w-0 text-center md:text-left">
          <h1 className="font-display font-extrabold [font-variation-settings:'wdth'_75]">
            <span className="relative isolate mx-auto block w-fit text-[clamp(5rem,13vw,12rem)] leading-[0.83] tracking-[-0.075em] md:mx-0">
              <span aria-hidden="true" className="absolute -z-10 -left-[5%] top-[9%] h-[46%] w-[117%] -rotate-[5deg] bg-[#AD94FA] [clip-path:polygon(3%_4%,100%_0,98%_96%,0_100%)]" />
              404
              <MarkerDoodle kind="starSolid" weight={2} className="absolute -right-[26%] top-[10%] w-[18%] rotate-12" />
            </span>{" "}
            <span className="relative mt-3 inline-block pb-3 text-[clamp(2rem,5.2vw,4rem)] leading-[0.95] tracking-[-0.055em]">
              DISK NOT FOUND.
              <svg aria-hidden="true" focusable="false" viewBox="0 0 360 14" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-3 w-full">
                <path d="M4 7 C107 2 246 4 356 9" fill="none" stroke="#F0388F" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-[31ch] text-base leading-snug sm:text-lg md:mx-0 md:mt-5 lg:text-xl">
            Oops! Looks like this page got lost somewhere in the archives.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 md:justify-start lg:mt-7">
            <Link href={ROUTES.HOME} className="inline-flex min-h-11 items-center bg-[#111111] px-5 py-3 text-sm font-semibold tracking-wide text-white hover:bg-[#38229E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5] lg:px-7 lg:text-base">
              BACK TO HOME
            </Link>
            <Link href={ROUTES.DOMAINS} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline decoration-2 underline-offset-4 hover:text-[#38229E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5]">
              EXPLORE DOMAINS
              <MarkerDoodle kind="arrow" weight={2} className="size-5 -rotate-12" />
            </Link>
          </div>
          <p className="mt-4 inline-flex -rotate-3 items-center gap-2 font-marker text-sm text-[#176344] md:ml-5 md:text-base">
            <MarkerDoodle kind="loopArrow" color="#176344" weight={2} className="size-7 -rotate-45" />
            wrong turn? we&apos;ve got you.
          </p>
        </div>
      </div>
    </section>
  );
}
