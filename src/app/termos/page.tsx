import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { LIMITS, MIN_AGE } from "@/domain/constants";

export const metadata: Metadata = { title: "Termos de Uso · UNIVER25" };

/** Resumo das regras do produto (regras-do-univer25.md). */
export default function TermsPage() {
  return (
    <LegalPage
      title="Termos de Uso"
      sections={[
        {
          heading: "Conta",
          body: (
            <p>
              Para criar uma conta é preciso ter {MIN_AGE} anos ou mais. Os dados dos charts vêm do Last.fm, conectado por
              autorização na sua própria conta.
            </p>
          ),
        },
        {
          heading: "Grupos",
          body: (
            <>
              <p>
                Os grupos são privados e só se entra por convite. Cada grupo tem até {LIMITS.maxMembersPerGroup} membros, e
                cada pessoa participa de até {LIMITS.maxGroupsPerUser} grupos.
              </p>
              <p>
                O administrador abre e fecha as entradas, pode remover membros e passar a administração. As semanas
                fechadas de um grupo iniciado não são recalculadas.
              </p>
            </>
          ),
        },
        {
          heading: "Charts",
          body: (
            <p>
              O chart é calculado a partir do top 25 semanal de cada membro, de sexta 00h a quinta 23h59 (horário de
              Brasília). Plays registrados depois do fechamento não entram.
            </p>
          ),
        },
      ]}
    />
  );
}
