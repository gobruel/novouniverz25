import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignUpFlow } from "@/components/auth/SignUpFlow";

export const metadata: Metadata = { title: "Criar conta · UNIVER25" };

export default function Page() {
  return (
    <AuthShell>
      {/* Lê a URL (useSearchParams): precisa de Suspense. */}
      <Suspense fallback={null}>
        <SignUpFlow />
      </Suspense>
    </AuthShell>
  );
}