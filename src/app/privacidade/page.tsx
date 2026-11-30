import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { PRIVACY } from "@/data/legal-texts";

export const metadata: Metadata = { title: PRIVACY.metaTitle };

export default function PrivacyPage() {
  return <LegalPage doc={PRIVACY} />;
}
