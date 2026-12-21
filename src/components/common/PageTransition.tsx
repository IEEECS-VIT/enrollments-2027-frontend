"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { isWipingTo } from "@/components/common/PageWipe";

interface PageTransitionProps {
  children: ReactNode;
}

function PageFrame({ pathname, children }: { pathname: string; children: ReactNode }) {
  const [animate] = useState(() => !isWipingTo(pathname));

  return (
    <div className={`${animate ? "animate-page-enter " : ""}relative flex flex-1 flex-col`}>
      {children}
    </div>
  );
}

export function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname();

  return (
    <PageFrame key={pathname} pathname={pathname}>
      {children}
    </PageFrame>
  );
}
