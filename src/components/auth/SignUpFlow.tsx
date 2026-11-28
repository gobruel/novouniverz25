"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { startPageLoading } from "@/components/layout/PageLoadingBar";
import { MailCheck } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { PasswordField, TextField } from "@/components/ui/TextField";
import { validateAge, validateEmail, validateNewPassword } from "@/domain/auth-validation";
import { MIN_AGE, PASSWORD_MIN_LENGTH } from "@/domain/constants";
import { isSupabaseMode } from "@/lib/supabase";
import { LastfmReturnNotice, useLastfmReturn } from "@/components/ui/LastfmReturnNotice";
import { normalizeHandle, suggestHandleFromLastfm, validateDisplayName, validateHandle } from "@/domain/profile-rules";
import { authService, currentAuthUserId } from "@/services/auth";
import { isHandleTaken, profileService } from "@/services/profile";
import { createSimulatedAccount } from "@/services/session";
import { ProfileStep, type ProfileValues, type ProfileSubmitResult } from "./ProfileStep";
import { AuthHeading, authLinkClass } from "./AuthShell";
import { SimulationNote } from "./SimulationNote";

type Step = "form" | "confirm-email" | "lastfm" | "profile";
type Errors = Partial<Record<"email" | "password" | "age", string>>;

/**
 * Cadastro (fluxo de autenticação 1.jpeg + mapa-de-telas › Cadastro):
 * formulário → confirmação de e-mail → Last.fm opcional → "Seu perfil" (nome, @
 * e foto, sugeridos pelo Last.fm) → Dashboard (decidido em 27/11/2026).
 */
export function SignUpFlow() {
  const router = useRouter();
  const params = useSearchParams();
  // ?etapa=lastfm: volta do link de confirmação do e-mail (/auth/retorno), segue para o Last.fm.
  // ?etapa=perfil: volta da autorização no Last.fm. Se ela não deu certo, mostra de novo a etapa do Last.fm com o aviso.
  const etapa = params.get("etapa");
  const returned = params.get("lastfm");
  const initialStep: Step =
    etapa === "perfil" ? (returned && returned !== "conectado" ? "lastfm" : "profile") : etapa === "lastfm" ? "lastfm" : "form";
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
    // No modo real a conta já existe: depois da autorização, a pessoa volta para "Seu perfil".
    const result = await authService.connectLastfm("/cadastro?etapa=perfil");
    if (result.ok) {
      setLastfm({ status: "connected", username: result.username });
      setStep("profile");
    } else setLastfm({ status: "idle" });
  }

  // A etapa fica na URL: quem sai para o Last.fm e volta pelo navegador sem autorizar
  // cai de novo na etapa do Last.fm, e não no formulário (a conta já existe).
  useEffect(() => {
    if (!isSupabaseMode || (step !== "lastfm" && step !== "profile")) return;
    const want = step === "lastfm" ? "lastfm" : "perfil";
    if (new URLSearchParams(window.location.search).get("etapa") === want) return;
    const next = new URLSearchParams(window.location.search);
    next.set("etapa", want);
    router.replace(`/cadastro?${next.toString()}`, { scroll: false });
  }, [step, router]);

  // A volta do Last.fm já marcou "connected" (o parâmetro some da URL logo depois).
  const connected = lastfm.status === "connected";

  const loadSuggestion = useCallback(async () => {
    if (isSupabaseMode) return connected ? profileService.lastfmSuggestion("") : null;
    // Simulação: a conta só nasce no fim; a sugestão sai do usuário do Last.fm simulado.
    if (!lastfm.username) return null;
    const handle = suggestHandleFromLastfm(lastfm.username);
    return { username: lastfm.username, displayName: lastfm.username, handle, handleAvailable: !isHandleTaken(handle, ""), imageUrl: null };
  }, [connected, lastfm.username]);

  async function saveProfile(values: ProfileValues): Promise<ProfileSubmitResult> {
    if (isSupabaseMode) {
      const userId = await currentAuthUserId();
      if (!userId) return { ok: false, errors: {}, message: "Sua sessão terminou. Entre de novo para continuar." };
      const result = await profileService.updateProfile(userId, { displayName: values.displayName, handle: values.handle });
      if (!result.ok) return result;
      if (values.useLastfmPhoto) await profileService.useLastfmPhoto(userId, true);
    } else {
      const errors = {
        displayName: validateDisplayName(values.displayName) ?? undefined,
        handle: validateHandle(values.handle, (h) => isHandleTaken(h, "")) ?? undefined,
      };
      if (errors.displayName || errors.handle) return { ok: false, errors };
      createSimulatedAccount(email, lastfm.status === "connected" ? lastfm.username : undefined, {
        displayName: values.displayName,
        handle: normalizeHandle(values.handle),
      });
    }
    startPageLoading();
    router.push("/dashboard");
    return { ok: true };
  }

  if (step === "confirm-email") {
    return (
      <div className="animate-enter">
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
      <div className="animate-enter">
        <AuthHeading title="Conecte seu Last.fm">
          É do Last.fm que vêm os dados dos charts. A conexão é feita por autorização no próprio Last.fm. Se preferir,
          conecte depois, pelo Dashboard.
        </AuthHeading>
        {lastfm.status === "connected" ? (
          <>
            <Alert tone="success">
              {lastfm.username ? `Last.fm conectado como ${lastfm.username}.` : "Last.fm conectado. Seu histórico entrou na fila de sincronização."}
            </Alert>
            <Button className="mt-6 w-full" size="lg" onClick={() => setStep("profile")}>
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
                setStep("profile");
              }}
            >
              Fazer depois
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (step === "profile") {
    return <ProfileStep key="profile" lastfmConnected={connected || Boolean(lastfm.username)} loadSuggestion={loadSuggestion} onSubmit={saveProfile} />;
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
