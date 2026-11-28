"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { refreshRemote } from "@/data/remote-store";
import { isSupabaseMode, supabase } from "@/lib/supabase";
import { AuthHeading } from "./AuthShell";

/** Só caminhos do próprio site. */
function safeNext(raw: string | null) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
}

/**
 * Volta dos links do e-mail (confirmação de cadastro, recuperação de senha,
 * troca de e-mail): troca o código do link pela sessão e segue para a tela certa.
 */
export function AuthReturn() {
  const router = useRouter();
  const params = useSearchParams();
  const code = params.get("code");
  const next = safeNext(params.get("para"));
  // Link sem código, com erro do Supabase, ou no modo simulado: não há o que trocar.
  const invalid = !isSupabaseMode || !code || Boolean(params.get("error"));
  const [failed, setFailed] = useState(false);
  // O código só vale uma vez (o React roda o efeito duas vezes em desenvolvimento).
  const exchanged = useRef(false);

  useEffect(() => {
    if (invalid || !code || exchanged.current) return;
    exchanged.current = true;
    void supabase()
      .auth.exchangeCodeForSession(code)
      .then(async ({ error }) => {
        if (error) return setFailed(true);
        await refreshRemote();
        router.replace(next);
      });
  }, [invalid, code, next, router]);

  if (invalid || failed) {
    // Link do cadastro: o caminho é entrar (a conta já existe), não pedir nova senha.
    if (next.startsWith("/cadastro")) {
      return (
        <div className="animate-enter">
          <TriangleAlert aria-hidden size={36} className="mb-4 text-warning-500" />
          <AuthHeading title="Link inválido ou expirado">
            O link de confirmação pode já ter sido usado, ou ter sido aberto em outro navegador. Entre com seu e-mail e
            senha para continuar.
          </AuthHeading>
          <div className="mt-6 flex flex-col gap-3">
            <Link href="/entrar" className={buttonClasses("primary", "lg")}>
              Ir para o login
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div>
        <TriangleAlert aria-hidden size={36} className="mb-4 text-warning-500" />
        <AuthHeading title="Link inválido ou expirado">
          O link pode já ter sido usado, ou ter sido aberto em outro navegador. Peça um novo e abra no mesmo navegador
          em que você pediu.
        </AuthHeading>
        <div className="mt-6 flex flex-col gap-3">
          <Link href="/recuperar-senha" className={buttonClasses("primary", "lg")}>
            Pedir um novo link de senha
          </Link>
          <Link href="/entrar" className={buttonClasses("ghost", "lg")}>
            Ir para o login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center py-10">
      <Spinner label="Conferindo o link…" />
    </div>
  );
}
