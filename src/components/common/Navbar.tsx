"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthState } from "@/lib/auth";
import { NAV_ITEMS, ROUTES } from "@/lib/siteConfig";
import { BrandLogo } from "@/components/common/BrandLogo";
import { isDomainSlide, wipeTo } from "./PageWipe";
import { ArrowUpRightIcon } from "@/components/common/Icons";

export function Navbar() {
  const pathname = usePathname();
  const auth = useAuthState();
  const isLoginRoute = pathname === ROUTES.LOGIN;
  const pinned = pathname === ROUTES.ABOUT;
  const authLabel =
    auth.status === "registered"
      ? auth.user.username
        ? `@${auth.user.username}`
        : auth.user.name
      : "Log in";

  return (
    <header className={`${pinned ? "sticky top-0" : "relative"} z-40 w-full h-[var(--navbar-height)] shrink-0 border-b border-[#111111] bg-[#FAF6F3]`}>
      <div className="mx-auto flex h-full w-full items-center justify-between gap-2 px-2 sm:px-6 lg:px-10 xl:px-14">
        <BrandLogo />

        <nav
          aria-label="Primary navigation"
          className="flex min-w-0 items-center gap-1 sm:gap-4 lg:gap-7 xl:gap-9"
        >
          <ul className="grid grid-cols-3 items-center text-center sm:flex sm:gap-1 lg:gap-6 xl:gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;

              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onNavigate={(event) => {
                      if (isDomainSlide(pathname, item.href)) {
                        event.preventDefault();
                        wipeTo(item.href);
                      }
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`block font-mono text-[10px] sm:text-xs lg:text-sm tracking-[0.05em] px-1 py-1.5 lg:tracking-[0.12em] lg:px-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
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
            className={`inline-flex shrink-0 items-center justify-center gap-1 p-1.5 text-[#111111] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
              isLoginRoute
                ? "bg-[#F7DE55]"
                : "hover:bg-[#F7DE55]/45 hover:translate-x-0.5 hover:-translate-y-0.5"
            }`}
          >
            <span className="font-marker text-sm">{authLabel}</span>
            <ArrowUpRightIcon className="h-5 w-5 lg:h-6 lg:w-6" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
