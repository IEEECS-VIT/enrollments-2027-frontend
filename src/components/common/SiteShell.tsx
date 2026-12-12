import type { ReactNode } from "react";
import { FontSwitcher } from "@/components/common/FontSwitcher";
import { Navbar } from "@/components/common/Navbar";
import { PageTransition } from "@/components/common/PageTransition";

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
      <FontSwitcher />
    </div>
  );
}
