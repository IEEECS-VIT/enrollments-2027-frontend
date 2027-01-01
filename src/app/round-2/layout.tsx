import type { ReactNode } from "react";
import { EnrollBackdrop } from "@/components/enroll/EnrollBackdrop";

export default function Round2Layout({ children }: { children: ReactNode }) {
  return <>
    <EnrollBackdrop subtle />
    {children}
  </>;
}
