import type { ReactNode } from "react";
import { Navbar } from "@/components/common/Navbar";
import { PageTransition } from "@/components/common/PageTransition";
import { PageWipe } from "@/components/common/PageWipe";

interface SiteShellProps {
  children: ReactNode;
}

export function SiteShell({ children }: SiteShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF6F3] text-[#111111]">
      <Navbar />
      <main className="flex flex-1 flex-col">
        <PageTransition>{children}</PageTransition>
      </main>
      <PageWipe />
    </div>
  );
}
