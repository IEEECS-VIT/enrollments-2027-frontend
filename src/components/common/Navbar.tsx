"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, ROUTES } from "@/lib/siteConfig";
import { BrandLogo } from "@/components/common/BrandLogo";
import { ArrowUpRightIcon } from "@/components/common/Icons";

export function Navbar() {
  const pathname = usePathname();
  const isLoginRoute = pathname === ROUTES.LOGIN;

  return (
    <header className="relative z-40 w-full h-[var(--navbar-height)] shrink-0 border-b border-[#111111] bg-[#FAF6F3]">
      <div className="mx-auto flex h-full w-full items-center justify-between px-6 lg:px-10 xl:px-14">
        <BrandLogo />

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-4 lg:gap-7 xl:gap-9"
        >
          <ul className="flex items-center gap-3 lg:gap-6 xl:gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== ROUTES.HOME && pathname.startsWith(`${item.href}/`));

              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-block whitespace-nowrap font-mono text-xs lg:text-sm tracking-[0.12em] px-2.5 lg:px-3 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                      isActive
                        ? "bg-[#F7DE55] font-medium text-[#111111]"
                        : "text-[#111111] hover:bg-[#F7DE55]/45"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <Link
            href={ROUTES.LOGIN}
            aria-label="Go to login"
            aria-current={isLoginRoute ? "page" : undefined}
            className={`inline-flex items-center justify-center p-1.5 text-[#111111] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
              isLoginRoute
                ? "bg-[#F7DE55]"
                : "hover:bg-[#F7DE55]/45 hover:translate-x-0.5 hover:-translate-y-0.5"
            }`}
          >
            <ArrowUpRightIcon className="h-5 w-5 lg:h-6 lg:w-6" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
