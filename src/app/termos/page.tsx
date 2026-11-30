import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { TERMS } from "@/data/legal-texts";

export const metadata: Metadata = { title: TERMS.metaTitle };

export default function TermsPage() {
  return <LegalPage doc={TERMS} />;
}
