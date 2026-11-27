import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { ACCOUNT_DELETION_DAYS, MIN_AGE } from "@/domain/constants";

export const metadata: Metadata = { title: "Política de Privacidade · UNIVER25" };

/** Resumo de regras-do-univer25.md › Privacidade e exclusão e › Armazenamento. */
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Política de Privacidade"
      sections={[
        {
          heading: "O que guardamos",
          body: (
            <>
              <p>Seu e-mail, nome, @ e, se você conectar, a sua conta do Last.fm (por autorização no próprio Last.fm).</p>
              <p>
                Das músicas, guardamos só o seu top 25 semanal de artistas, músicas e álbuns, com os plays. Não guardamos
                cada música ouvida.
              </p>
            </>
          ),
        },
        {
          heading: "Quem vê o quê",
          body: (
            <>
              <p>Quem participa de um grupo mostra o seu top aos membros desse grupo.</p>
              <p>Seu perfil completo aparece para amigos e para quem divide um grupo com você. Os outros veem só nome e @.</p>
            </>
          ),
        },
        {
          heading: "Idade mínima",
          body: <p>O UNIVER25 é para quem tem {MIN_AGE} anos ou mais.</p>,
        },
        {
          heading: "Seus controles",
          body: (
            <>
              <p>Você pode desconectar o Last.fm a qualquer momento: a sincronização para.</p>
              <p>
                Ao apagar o perfil, seus dados pessoais são removidos em até {ACCOUNT_DELETION_DAYS} dias. As semanas que já
                fecharam continuam nos charts dos grupos, com a sua participação aparecendo como “Usuário removido”.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
