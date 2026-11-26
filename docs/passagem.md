# Passagem

Documento de passagem entre sessões: o que já existe, onde está e qual é o próximo passo.
Atualizado em 26/11/2026 (Parte A, etapa 3 concluída).

## Como rodar

```
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção
npm run lint
npx tsc --noEmit   # checagem de tipos (rodar depois de um build ou dev)
```

Stack: Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS 4. Ícones: `lucide-react`.
Leia `AGENTS.md`: esta versão do Next tem mudanças; a documentação certa fica em `node_modules/next/dist/docs/`.

Repositório: https://github.com/gobruel/novouniverz25 (privado). Branch `main`.

## Fase 1 › Parte A — andamento

| Etapa | Situação |
|---|---|
| 1. Base visual (tokens, componentes, página interna) | Pronta |
| 2. Landing, cadastro, login e recuperação de senha (simulados) | Pronta |
| Fixture: rankings individuais e chart provisório | Pronta |
| 3. Dashboard e grupos (criar, entrar, trocar grupo, rascunho/iniciar) | Pronta |
| 4. Tela de Grupo com Chart | A fazer |

## Rotas

| Rota | O que é |
|---|---|
| `/` | Landing page |
| `/cadastro` | Cadastro → confirmação de e-mail → Last.fm opcional → sucesso |
| `/entrar` | Login |
| `/recuperar-senha` | Recuperação de senha → "E-mail enviado" |
| `/design-system` | Página interna com todos os tokens e componentes |
| `/dashboard` | Dashboard: resumo do grupo principal, troca de grupo, Meus grupos / Entrar / Criar |
| `/convite/CODIGO` | Entrada por link de convite (prévia, avisos, confirmação) |

Ainda dão 404: `/termos`, `/privacidade`, `/suporte`. O login leva ao Dashboard; o sucesso do cadastro ainda volta para `/` (a conta nova não existe na fixture). "Abrir grupo", "Ver chart completo" e as setas dos cards "Top 1" ficam desabilitados até a etapa 4.

## Onde está cada coisa

```
src/
  app/                  rotas (uma pasta por rota) e globals.css (tokens + escala tipográfica)
  components/
    ui/                 componentes reutilizáveis (Button, IconButton, Card, Tabs, SegmentedControl,
                        TextField/PasswordField/SearchField, Checkbox, Alert, Modal/ConfirmDialog,
                        Avatar/AvatarStack, CoverImage, MovementBadge, Tag/FilterChip, Stat/CountTile,
                        EmptyState, Spinner/Skeleton, SyncStatus)
    layout/             Header, Footer, PageLoadingBar
    brand/              Logo (provisório, em texto)
    landing/            ProductPreview, HowItWorks
    auth/               AuthShell, SignUpFlow, LoginForm, RecoveryFlow, SimulationNote
    dashboard/          DashboardScreen, WeekSummary, TopItemCard, StartGroupDialog, GroupsSection,
                        GroupCard, CreateGroupForm, JoinGroupFlow, InviteScreen, GroupSwitcher,
                        LastfmCard, SimulationBar
  domain/               types.ts, constants.ts, auth-validation.ts,
                        group-rules.ts (sexta mais próxima, próxima semana inteira, bloqueios de entrada,
                        limite, quem pode iniciar, leitura de código/link)
  data/
    fixtures/           users, groups, weeks, items, rankings (rankings individuais), charts (chart provisório),
                        accounts (contas de teste da autenticação simulada)
    repository.ts       único ponto de acesso aos dados; as telas não importam a fixture direto
    mock-store.ts       banco simulado: grupos, usuários e sessão, guardados no localStorage
    use-mock-db.ts      hook que faz as telas acompanharem o banco simulado
    group-summary.ts    resumo semanal do grupo para o Dashboard (lê o chart pronto, não calcula)
    simulation.ts       usuários do "Ver como" e convites de teste
    landing.ts          textos e dados de demonstração da Landing
  services/             auth.ts, groups.ts (GroupService simulado: prévia, entrar, criar, iniciar),
                        session.ts (usuário simulado, grupo principal, conexão Last.fm)
  lib/                  cn (classes), format (datas em horário de Brasília)
```

## Convenções adotadas

- Tokens de cor no `@theme` de `globals.css` (amostrados das capturas do Figma). Usar classes como `bg-primary-500`, `text-fg-muted`, `bg-move-up`.
- Escala tipográfica como utilitários: `text-display`, `text-h1`…`text-h4`, `text-body1`…`text-body4`, `text-label1`…`text-label3`.
- **Títulos em Open Sans** (`font-display`); texto corrido em Geist; datas e metadados em Geist Mono.
- **Botões em peso Medium (500)**.
- A linha roxa no topo é a **barra de carregamento da página** (`PageLoadingBar`), não um enfeite. Para navegação por código, chamar `startPageLoading()`.
- Dados fixos ficam em `src/data/`, nunca dentro dos componentes. Limites ficam em `src/domain/constants.ts`.
- Autenticação simulada: os e-mails de teste que disparam cada estado aparecem na própria tela ("Modo simulado") e estão em `src/data/fixtures/accounts.ts`.
- **Modo simulado do Dashboard:** a faixa azul tem "Ver como" (Gabriel: admin do Univerzais e membro do rascunho; Solange: admin do rascunho e no limite de 5 grupos; Theo; Lia: sem Last.fm; Bia: sem grupos), a lista de convites de teste e "Restaurar dados". Sem login, a simulação abre como Gabriel.
- **Convites de teste:** `UNIV-7K2Q` iniciado, `MADR-3XP9` rascunho, `DOUZ-12PT` rascunho com início no futuro, `LADO-B4B4` entradas fechadas, `CORA-2020` lotado. Qualquer outro código é inválido. O campo aceita código ou link.
- **Chart provisório:** `fixtures/charts.ts` foi gerado uma vez a partir de `fixtures/rankings.ts` por um script descartável (fora do repositório), seguindo as regras de pontuação e desempate. Não editar à mão; a Parte B troca pelo motor com testes. Os grupos Douze Points, Lados B e Coral não têm semana fechada e mostram o estado vazio.

## Decisões tomadas nesta fase

Registradas nos próprios documentos:

- `prioridades.md` › "Decisões da Parte A": stack, blocos do Figma fora da Fase 1, abas "em breve", estatísticas, autenticação simulada, sem login social, recuperação de senha que não revela se a conta existe, textos da Landing aprovados e "é grátis" mantido.
- `regras-do-univer25.md` › Privacidade: idade mínima declarada por **caixa de confirmação**.
- `regras-do-univer25.md` › Ciclo de vida: o grupo nasce com o criador como administrador.
- `regras-do-univer25.md` › Sincronização: membro sem dados na semana só não conta, sem aviso.
- `regras-do-univer25.md` › Plays da semana: soma dos plays de todos os itens do ranking exibido (muda com a categoria e o tamanho do chart).

## Pendências conhecidas

- **Plays e tamanho do chart:** como os plays somam só o ranking exibido, o Univerzais (Top 10) e o rascunho (Top 25) mostram totais diferentes para os mesmos ouvintes. É esperado.
- **Semana vazia:** coberta por um membro (Solange não ouviu nada em 23/10). Nenhum grupo da fixture tem uma semana inteira sem dados, porque os rankings pertencem ao usuário e Gabriel está nos dois grupos. O estado vazio do grupo aparece nos grupos sem semana fechada.
- **Sem recálculo real do rascunho:** entrar num grupo em rascunho registra a entrada e mostra o aviso, mas o chart só é recalculado pelo motor da Parte B. Grupos criados na simulação não têm chart.
- **Sem textos de apoio nos tamanhos de chart:** o Figma mostra "Alta rotatividade / Equilíbrio e disputa / Recomendado" para Top 5/10/25. Como os tamanhos agora são 10/15/25 e não há recomendação decidida, os botões mostram só "Top 10/15/25" e nenhum vem marcado.
- **`[DECIDIR]` Ranking usado no resumo do Dashboard:** o texto "bateram X plays" usa o ranking de artistas. Confirmar se é essa a categoria.
- **Fora desta etapa (estão no Figma do Dashboard):** "Ouvinte do momento", "+10% mais Pop" (mix de gêneros) e "1 atualiza hoje" (contagem para a próxima atualização) não aparecem. O compartilhar aparece desabilitado.
- **Convite expirado:** o modelo não tem validade de convite; código desconhecido aparece como "Convite inválido ou expirado".
- **Assets do Figma ainda não exportados:** o logo (hoje em texto), os avatares ilustrados (hoje iniciais sobre a cor) e os ícones (hoje Lucide, parecidos com os do Figma).
- **Body 4 da escala tipográfica:** o style guide diz "Black. 45"; usei 12px. Confirmar.
- **Sem tema claro e sem notificações:** os botões aparecem desabilitados. O link do Discord ainda não tem endereço.
- **Sem testes automáticos:** eles entram com o motor do chart (Parte B).

## Próximo passo

1. **Etapa 4, tela de Grupo com Chart** (`design/grupo.jpeg`, `filtro ranking 1/2.jpeg`, `interação item - chart run.jpeg`): rota do grupo, categorias, seletor de semanas, busca, filtros de movimento e de informações com etiquetas removíveis, expansão do item e Chart Run, a partir de `getGroupWeekChart`. Ligar "Abrir grupo", "Ver chart completo" e as setas dos cards "Top 1".
2. Depois, a Parte B: motor do chart com testes, substituindo `fixtures/charts.ts`.
