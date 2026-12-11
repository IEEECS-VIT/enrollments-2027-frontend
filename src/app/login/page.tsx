import type { Metadata } from "next";
import { LoginStage } from "@/components/login";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: SITE_META.LOGIN_TITLE,
  description: SITE_META.DESCRIPTION,
};

export default function LoginPage() {
  return <LoginStage />;
}
