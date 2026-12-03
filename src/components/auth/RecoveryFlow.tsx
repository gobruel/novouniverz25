"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { validateEmail } from "@/domain/auth-validation";
import { authService } from "@/services/auth";
import { AuthHeading, authLinkClass } from "./AuthShell";

/** Recuperação de senha (fluxo de autenticação 2 e 4.jpeg). */
export function RecoveryFlow() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [network, setNetwork] = useState<false | "network" | "rate-limit">(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function send() {
    setNetwork(false);
    setLoading(true);
    const result = await authService.requestPasswordReset(email);
    setLoading(false);
    if (result.ok) setSent(true);
    else setNetwork(result.error);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    if (!err) await send();
  }

  if (sent) {
    return (
      <div>
        <AuthHeading title="E-mail enviado">
          Enviamos um e-mail para você. Siga as instruções para recuperar o acesso à sua conta. Se não receber o e-mail em
          até duas horas, verifique sua pasta de spam ou entre em contato com{" "}
          <Link href="/suporte" className={`${authLinkClass} underline`}>
            nossa equipe de suporte
          </Link>
          .
        </AuthHeading>
        <div className="flex flex-col items-center gap-4">
          <Button size="sm" loading={loading} onClick={send}>
            Tentar novamente
          </Button>
          {network === "rate-limit" ? (
            <Alert tone="warning">Muitas tentativas seguidas. Espere alguns minutos e tente de novo.</Alert>
          ) : network ? (
            <Alert tone="error">Não conseguimos reenviar. Tente de novo em instantes.</Alert>
          ) : null}
          <Link href="/entrar" className={`${authLinkClass} underline`}>
            Voltar para o login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AuthHeading title="Recuperar senha">
        Insira seu endereço de e-mail e enviaremos um link para redefinir sua senha.
      </AuthHeading>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-busy={loading}>
        {network === "rate-limit" ? (
          <Alert tone="warning">Muitas tentativas seguidas. Espere alguns minutos e tente de novo.</Alert>
        ) : network ? (
          <Alert tone="error">Ops. Não conseguimos nos conectar. Verifique sua internet e tente novamente.</Alert>
        ) : null}
        <TextField
          label="E-mail"
          hideLabel
          type="email"
          autoComplete="email"
          placeholder="seuemail@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <Button type="submit" size="lg" loading={loading}>
          {loading ? "Enviando…" : "Enviar link de recuperação"}
        </Button>
        <Link href="/entrar" className={`${authLinkClass} mt-4 self-center underline`}>
          Voltar para o login
        </Link>
      </form>
    </div>
  );
}
