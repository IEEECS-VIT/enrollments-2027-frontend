import { ArrowUpRightIcon } from "@/components/common/Icons";
import { SITE_META } from "@/lib/siteConfig";

export const metadata = { title: "Contact | " + SITE_META.TITLE };

const contacts = [
  ["ieeecs@vit.ac.in", "mailto:ieeecs@vit.ac.in"],
  ["Instagram", "https://www.instagram.com/ieeecs_vit/"],
  ["LinkedIn", "https://www.linkedin.com/company/ieee-cs-vit"],
];

export default function ContactPage() {
  return (
    <div className="grid flex-1 -mt-[var(--navbar-height)] place-items-center bg-[#fff5e6] bg-[url(/landingPage/grain.svg)] bg-blend-soft-light px-5 pb-20 pt-[calc(5rem+var(--navbar-height))]">
      <section className="w-full max-w-2xl border-[3px] bg-[#61b9aa] p-3 shadow-[7px_8px_0_#111]">
        <div className="border p-6 md:p-12">
          <p className="text-xs font-bold tracking-[.2em] sm:text-base">06 / CONTACT</p>
          <h1 className="mt-4 text-4xl leading-none font-extrabold tracking-tight sm:text-7xl">
            GET IN TOUCH.
          </h1>
          <p className="mt-3 mb-10">IEEE Computer Society, VIT Vellore</p>
          {contacts.map(([name, href]) => (
            <a
              key={name}
              className="flex items-center justify-between border-t py-4 text-lg font-bold hover:underline sm:text-2xl"
              href={href}
            >
              {name} <ArrowUpRightIcon className="size-6" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
