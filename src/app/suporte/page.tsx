import type { Metadata } from "next";
import { AccountHeader } from "@/components/layout/AccountHeader";
import { Footer } from "@/components/layout/Footer";
import { SupportScreen } from "@/components/support/SupportScreen";

export const metadata: Metadata = { title: "Suporte · UNIVER25" };

export default function SupportPage() {
  return (
    <>
      <AccountHeader />
      <SupportScreen />
      <Footer />
    </>
  );
}
