import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { APP_NAME } from "@/config/app";
import { confidentialite } from "@/content/legal";

export const metadata: Metadata = { title: `${confidentialite.title} — ${APP_NAME}` };

export default function Page() {
  return <LegalPage doc={confidentialite} />;
}
