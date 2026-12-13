"use client";

import Link from "next/link";
import { useEffect } from "react";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import { ROUTES } from "@/lib/siteConfig";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

function CrashMonitor() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 630 540" className="block h-auto w-full">
      <defs>
        <pattern id="crash-screen-scanlines" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 1H6" stroke="#111111" strokeOpacity=".18" />
        </pattern>
      </defs>

      <path d="M7 103l25 1M29 46l29 37M72 11l2 36" fill="none" stroke="#111111" strokeWidth="5.5" strokeLinecap="round" />
      <rect x="103" y="42" width="523" height="426" rx="26" fill="#111111" />
      <path d="M296 438h109l29 83H267z" fill="#C6BFB1" stroke="#111111" strokeWidth="4.5" strokeLinejoin="round" />
      <rect x="220" y="512" width="259" height="24" rx="5" fill="#D6D0C2" stroke="#111111" strokeWidth="4.5" />
      <rect x="89" y="30" width="524" height="425" rx="25" fill="#D3CDBF" stroke="#111111" strokeWidth="4.5" />
      <rect x="114" y="56" width="474" height="339" rx="18" fill="#1B1B1B" stroke="#111111" strokeWidth="6" />
      <rect x="129" y="70" width="444" height="310" rx="11" fill="#4546B6" />
      <rect x="129" y="70" width="444" height="310" rx="11" fill="url(#crash-screen-scanlines)" />

      <g fill="#FFFCF6" fontFamily="ui-monospace, Consolas, monospace">
        <text x="156" y="180" fontSize="84" fontWeight="700">:(</text>
        <text x="158" y="222" fontSize="20" fontWeight="700">
          <tspan x="158">YOU BROKE THE</tspan>
          <tspan x="158" dy="26">INTERNET.</tspan>
        </text>
        <text x="158" y="290" fontSize="15">just kidding. probably.</text>
        <text x="158" y="349" fontSize="13">RECOVERY AVAILABLE_</text>
      </g>

      <path d="M138 419v17m10-17v17m10-17v17m10-17v17m10-17v17" stroke="#777875" strokeWidth="3" />
      <circle cx="556" cy="426" r="7" fill="#38A875" stroke="#111111" strokeWidth="1.5" />
    </svg>
  );
}

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section aria-labelledby="crash-heading" className="grid min-w-0 flex-1 place-items-center bg-[#EEE6D8] px-6 py-8 sm:px-10 md:py-12">
      <div className="grid w-full max-w-[70rem] items-center gap-7 md:grid-cols-[minmax(0,4fr)_minmax(0,3fr)] md:gap-7 lg:gap-8">
        <div className="mx-auto w-full max-w-md md:max-w-none">
          <CrashMonitor />
        </div>

        <div className="mx-auto w-full min-w-0 max-w-md text-[#111111] md:max-w-none">
          <h1 id="crash-heading" className="relative isolate w-fit max-w-full font-display text-[clamp(4rem,8vw,7rem)] leading-[0.85] font-extrabold tracking-[-0.075em] [font-variation-settings:'wdth'_75]">
            <span aria-hidden="true" className="absolute -left-1 top-[16%] -z-10 h-[63%] w-[min(150%,75vw)] -rotate-[5deg] bg-[#AD94FA]" />
            OOPS!
          </h1>

          <p className="relative mt-6 w-fit pb-3 pr-6 font-display text-[clamp(1.6rem,3.3vw,2.65rem)] leading-[1.02] font-extrabold tracking-[-0.035em] [font-variation-settings:'wdth'_90]">
            TECHNICAL<br />DIFFICULTIES.
            <svg aria-hidden="true" focusable="false" viewBox="0 0 280 12" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-3 w-full">
              <path d="M3 9C94 6 186 6 277 3" fill="none" stroke="#F0388F" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </p>
          <p className="mt-4 text-base leading-snug sm:text-lg lg:text-xl">
            Even computers have<br />bad days.
          </p>

          <div className="mt-5 flex flex-col items-start sm:mt-6">
            <button type="button" onClick={() => retry()} className="inline-flex min-h-12 w-full max-w-[15.5rem] cursor-pointer items-center justify-center gap-2 bg-[#111111] px-5 py-4 font-semibold text-white hover:bg-[#38229E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5]">
              TRY AGAIN
              <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15.2 6.5a6 6 0 1 1-5-2.5m0-2.2v4.5H5.7" />
              </svg>
            </button>
            <Link href={ROUTES.HOME} className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold hover:text-[#38229E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5]">
              BACK TO HOME
              <MarkerDoodle kind="arrow" color="#4546B6" weight={2.5} className="size-5 -rotate-40" />
            </Link>
          </div>
          <p className="mt-3 w-fit -rotate-3 pl-2 font-marker text-base text-[#176344] sm:text-lg">
            it&apos;s not you, it&apos;s us.
          </p>
        </div>
      </div>
    </section>
  );
}
