"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { startPageLoading } from "@/components/layout/PageLoadingBar";
import { CheckCircle2, MailCheck } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { PasswordField, TextField } from "@/components/ui/TextField";
import { validateAge, validateEmail, validateNewPassword } from "@/domain/auth-validation";
import { MIN_AGE, PASSWORD_MIN_LENGTH } from "@/domain/constants";
import { isSupabaseMode } from "@/lib/supabase";
import { LastfmReturnNotice, useLastfmReturn } from "@/components/ui/LastfmReturnNotice";
import { authService } from "@/services/auth";
import { createSimulatedAccount } from "@/services/session";
import { AuthHeading, authLinkClass } from "./AuthShell";
import { SimulationNote } from "./SimulationNote";

type Step = "form" | "confirm-email" | "lastfm" | "done";
type Errors = Partial<Record<"email" | "password" | "age", string>>;

/**
 * Cadastro (fluxo de autenticação 1.jpeg + mapa-de-telas › Cadastro):
 * formulário → confirmação de e-mail → Last.fm opcional → sucesso.
 */
export function SignUpFlow() {
  const router = useRouter();
  // ?etapa=lastfm: volta do link de confirmação do e-mail (/auth/retorno), segue para o Last.fm.
  const initialStep: Step = useSearchParams().get("etapa") === "lastfm" ? "lastfm" : "form";
  const [step, setStep] = useState<Step>(initialStep);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<"network" | null>(null);
  const [loading, setLoading] = useState(false);
  // Volta da autorização real no Last.fm (/cadastro?etapa=lastfm&lastfm=…).
  const lastfmReturn = useLastfmReturn();
  const [lastfm, setLastfm] = useState<{ status: "idle" | "loading" | "connected" | "skipped"; username?: string }>({
    status: lastfmReturn === "conectado" ? "connected" : "idle",
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {
      email: validateEmail(email) ?? undefined,
      password: validateNewPassword(password) ?? undefined,
      age: validateAge(ageConfirmed) ?? undefined,
    };
    setErrors(next);
    setFormError(null);
    if (next.email || next.password || next.age) return;

    setLoading(true);
    const result = await authService.signUp({ email, password });
    setLoading(false);
    // Com a confirmação desligada no projeto, a conta já entra direto.
    if (result.ok) setStep(result.needsConfirmation ? "confirm-email" : "lastfm");
    else if (result.error === "email-taken") setErrors({ email: "Este e-mail já está cadastrado. Tente entrar." });
    else setFormError("network");
  }

  async function connectLastfm() {
    setLastfm({ status: "loading" });
    // No modo real a conta já existe: depois da autorização, a pessoa cai direto no Dashboard.
    const result = await authService.connectLastfm("/dashboard");
    setLastfm(result.ok ? { status: "connected", username: result.username } : { status: "idle" });
  }

  if (step === "confirm-email") {
    return (
      <div>
        <MailCheck aria-hidden size={36} className="mb-4 text-secondary-500" />
        <AuthHeading title="Confirme seu e-mail">
          Enviamos um link de confirmação para <b>{email.trim()}</b>. Abra o e-mail e confirme para ativar sua conta.
        </AuthHeading>
        {isSupabaseMode ? (
          <p className="text-body3 text-fg-muted">
            Não chegou? Confira o spam. O link abre o UNIVER25 e continua o cadastro daqui.
          </p>
        ) : (
          <Button className="w-full" size="lg" onClick={() => setStep("lastfm")}>
            Já confirmei (simulação)
          </Button>
        )}
      </div>
    );
  }

  if (step === "lastfm") {
    return (
      <div>
        <AuthHeading title="Conecte seu Last.fm">
          É do Last.fm que vêm os dados dos charts. A conexão é feita por autorização no próprio Last.fm. Se preferir,
          conecte depois, pelo Dashboard.
        </AuthHeading>
        {lastfm.status === "connected" ? (
          <>
            <Alert tone="success">
              {lastfm.username ? `Last.fm conectado como ${lastfm.username}.` : "Last.fm conectado. Seu histórico entrou na fila de sincronização."}
            </Alert>
            <Button className="mt-6 w-full" size="lg" onClick={() => setStep("done")}>
              Continuar
            </Button>
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <LastfmReturnNotice result={lastfmReturn} />
            <Button size="lg" loading={lastfm.status === "loading"} onClick={connectLastfm}>
              {lastfm.status === "loading" ? "Aguardando autorização…" : isSupabaseMode ? "Autorizar no Last.fm" : "Autorizar no Last.fm (simulação)"}
            </Button>
            <Button
              size="lg"
              variant="ghost"
              disabled={lastfm.status === "loading"}
              onClick={() => {
                setLastfm({ status: "skipped" });
                setStep("done");
              }}
            >
              Fazer depois
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (step === "done") {
    return (
      <div>
        <CheckCircle2 aria-hidden size={36} className="mb-4 text-secondary-500" />
        <AuthHeading title="Conta criada!">
          {lastfm.status === "connected"
            ? "Tudo pronto. Agora é só criar um grupo ou entrar em um."
            : "Sua conta está pronta. Lembre de conectar o Last.fm pelo Dashboard para aparecer nos charts."}
        </AuthHeading>
        <Button
          size="lg"
          className="mt-6 w-full"
          onClick={() => {
            // No modo real, a conta já existe desde o "Registrar".
            if (!isSupabaseMode) createSimulatedAccount(email, lastfm.status === "connected" ? lastfm.username : undefined);
            startPageLoading();
            router.push("/dashboard");
          }}
        >
          Ir para o Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div>
      <AuthHeading title="Criar conta" />
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-busy={loading}>
        {formError === "network" ? (
          <Alert tone="error">Ops. Não conseguimos nos conectar. Verifique sua internet e tente novamente.</Alert>
        ) : null}
        <TextField
          label="Cadastrar com e-mail"
          type="email"
          autoComplete="email"
          placeholder="seuemail@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <PasswordField
          label="Senha"
          autoComplete="new-password"
          placeholder="Digite sua senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint={`Use ${PASSWORD_MIN_LENGTH} ou mais caracteres.`}
        />
        <Checkbox
          label={`Tenho ${MIN_AGE} anos ou mais.`}
          checked={ageConfirmed}
          onChange={(e) => setAgeConfirmed(e.target.checked)}
          error={errors.age}
        />
        <p className="text-body3">
          Ao criar uma conta, você concorda com nossos{" "}
          <Link href="/termos" className="text-primary-200 underline">
            Termos de Uso
          </Link>{" "}
          e{" "}
          <Link href="/privacidade" className="text-primary-200 underline">
            Política de Privacidade
          </Link>
        </p>
        <Button type="submit" size="lg" loading={loading}>
          {loading ? "Criando conta…" : "Registrar"}
        </Button>
        <p className="text-body3 text-fg-muted">
          Já tem uma conta?{" "}
          <Link href="/entrar" className={authLinkClass}>
            Entrar
          </Link>
        </p>
      </form>
      <SimulationNote flow="signup" />
    </div>
  );
}
