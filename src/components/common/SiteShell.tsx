import type { ReactNode } from "react";
import { Navbar } from "@/components/common/Navbar";
import { PageTransition } from "@/components/common/PageTransition";
import { PageWipe } from "@/components/common/PageWipe";
import { MusicPlayerProvider } from "@/components/common/IpodPlayer";
import { FloatingScrollbar } from "./FloatingScrollbar";
import { ModelPreload } from "./ModelPreload";

interface SiteShellProps {
  children: ReactNode;
}

export function SiteShell({ children }: SiteShellProps) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#FAF6F3] text-[#111111]">
      <MusicPlayerProvider>
        <Navbar />
        <main className="flex flex-1 flex-col">
          <PageTransition>{children}</PageTransition>
        </main>
      </MusicPlayerProvider>
      <FloatingScrollbar />
      <PageWipe />
      <ModelPreload />
    </div>
  );
}
