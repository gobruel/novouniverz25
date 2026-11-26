import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { RecoveryFlow } from "@/components/auth/RecoveryFlow";

export const metadata: Metadata = { title: "Recuperar senha · UNIVER25" };

export default function Page() {
  return (
    <AuthShell>
      <RecoveryFlow />
    </AuthShell>
  );
}