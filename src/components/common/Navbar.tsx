"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DISCORD_URL, NAV_ITEMS, ROUTES } from "@/lib/siteConfig";
import { BrandLogo } from "@/components/common/BrandLogo";
import { isDomainSlide, wipeTo } from "./PageWipe";
import { useRef, useState } from "react";
import { HeaderControls } from "./HeaderControls";
import s from "./Navbar.module.css";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);

  if (pathname === ROUTES.HOME) return null;
  return (
    <header
      className={s.navbar}
      data-dark={pathname === ROUTES.EVENTS}
      data-pinned={pathname === ROUTES.ABOUT}
    >
      <BrandLogo />
      <nav
        aria-label="Primary navigation"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            menu.current?.focus();
          }
        }}
      >
        <button
          ref={menu}
          type="button"
          aria-expanded={open}
          aria-controls="site-links"
          aria-label="Navigation menu"
          onClick={() => setOpen(!open)}
        >
          <svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true">
            <path d={open ? "M3 1L19 17M19 1L3 17" : "M0 3H22M0 9H22M0 15H22"} stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        <ul id="site-links" data-open={open}>
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== ROUTES.HOME && pathname.startsWith(`${item.href}/`));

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
                  className={s.link}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <a className={s.link} href={DISCORD_URL} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
              Discord<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </nav>
      <HeaderControls />
    </header>
  );
}
