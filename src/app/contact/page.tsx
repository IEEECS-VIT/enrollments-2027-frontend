import { ArrowUpRightIcon } from "@/components/common/Icons";
import { SITE_META } from "@/lib/siteConfig";
import ContactBackdrop from "./ContactBackdrop";

export const metadata = { title: "Contact | " + SITE_META.TITLE };

const contacts = [
  {
    name: "ieeecs@vit.ac.in",
    href: "mailto:ieeecs@vit.ac.in",
    logo: (
      <svg viewBox="0 0 24 24">
        <path fill="#4285f4" d="M2 21a2 2 0 0 1-2-2V7l5 3.75V21Z" />
        <path fill="#34a853" d="M22 21a2 2 0 0 0 2-2V7l-5 3.75V21Z" />
        <path fill="#ea4335" d="M5 4.5 12 9.75 19 4.5v6.25L12 16l-7-5.25Z" />
        <path fill="#c5221f" d="M0 7V6a3 3 0 0 1 4.8-1.65L5 4.5v6.25Z" />
        <path fill="#fbbc04" d="M24 7V6a3 3 0 0 0-4.8-1.65L19 4.5v6.25Z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/ieeecs_vit/",
    logo: (
      <svg viewBox="0 0 24 24">
        <defs>
          <linearGradient id="instagram" x1="0" y1="1" x2=".65" y2="0">
            <stop stopColor="#ffcb52" />
            <stop offset=".5" stopColor="#fa235a" />
            <stop offset="1" stopColor="#8334ce" />
          </linearGradient>
        </defs>
        <rect width="24" height="24" rx="6" fill="url(#instagram)" />
        <g fill="none" stroke="white" strokeWidth="1.8">
          <rect x="4" y="4" width="16" height="16" rx="5" />
          <circle cx="12" cy="12" r="3.9" />
        </g>
        <circle cx="17.1" cy="6.9" r="1.1" fill="white" />
      </svg>
    ),
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/ieee-cs-vit",
    logo: (
      <svg viewBox="0 0 24 24" fill="white">
        <rect width="24" height="24" rx="2" fill="#0a66c2" />
        <circle cx="5.4" cy="5.4" r="2.1" />
        <path d="M3.6 9h3.6v11.5H3.6ZM9.4 9h3.4v1.6c.6-1.1 1.9-1.9 3.5-1.9 3.7 0 4.3 2.4 4.3 5.5v6.3H17v-5.6c0-1.4 0-3.1-1.9-3.1-2 0-2.2 1.5-2.2 3v5.7H9.4Z" />
      </svg>
    ),
  },
];

export default function ContactPage() {
  return (
    <div className="relative grid flex-1 -mt-[var(--navbar-height)] place-items-center bg-[#eee6d8] px-4 pb-32 pt-[calc(2rem+var(--navbar-height))] sm:pt-[calc(5rem+var(--navbar-height))]">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <ContactBackdrop />
      </div>
      <section className="relative w-full max-w-2xl border-[3px] bg-[#61b9aa] p-2 shadow-[7px_8px_0_#111] sm:p-3">
        <div className="border px-4 py-7 sm:p-8 md:p-12">
          <p className="text-xs font-bold tracking-[.2em] sm:text-base">06 / CONTACT</p>
          <h1 className="mt-4 text-[clamp(2rem,8.9vw,4.5rem)] leading-none font-extrabold tracking-tight">
            GET IN TOUCH.
          </h1>
          <p className="mt-3 mb-8 text-sm sm:text-base">IEEE Computer Society, VIT Vellore</p>
          {contacts.map(({ name, href, logo }) => (
            <a
              key={name}
              className="group -mx-2 flex items-center gap-2 border-t px-2 py-3 text-base font-bold outline-offset-4 hover:bg-[#f7df55] focus-visible:bg-[#f7df55] active:bg-[#ffce47] motion-safe:transition-colors sm:gap-4 sm:text-2xl"
              href={href}
            >
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border-2 bg-[#fff9ea] p-1.5 shadow-[2px_2px_0_#111] motion-safe:transition-transform motion-safe:group-hover:-rotate-12 motion-safe:group-hover:scale-110 motion-safe:group-active:scale-95 sm:size-11 sm:p-2">
                {logo}
              </span>
              {name}
              <ArrowUpRightIcon className="ml-auto size-5 shrink-0 motion-safe:transition-transform motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:translate-x-1 sm:size-6" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
