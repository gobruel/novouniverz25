# Passagem

Documento de passagem entre sessões: o que já existe, onde está e qual é o próximo passo.
Atualizado em 26/11/2026.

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
| Fixture: rankings individuais e chart provisório | **Falta** (ver Próximo passo) |
| 3. Dashboard e grupos (criar, entrar, trocar grupo, rascunho/iniciar) | A fazer |
| 4. Tela de Grupo com Chart | A fazer |

## Rotas

| Rota | O que é |
|---|---|
| `/` | Landing page |
| `/cadastro` | Cadastro → confirmação de e-mail → Last.fm opcional → sucesso |
| `/entrar` | Login |
| `/recuperar-senha` | Recuperação de senha → "E-mail enviado" |
| `/design-system` | Página interna com todos os tokens e componentes |

Ainda dão 404: `/termos`, `/privacidade`, `/suporte`. O sucesso do cadastro e do login volta para `/`, porque o Dashboard ainda não existe.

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
  domain/               types.ts (tipos), constants.ts (limites e regras configuráveis), auth-validation.ts
  data/
    fixtures/           users, groups, weeks, items, accounts (contas de teste da autenticação simulada)
    repository.ts       único ponto de acesso aos dados; as telas não importam a fixture direto
    landing.ts          textos e dados de demonstração da Landing
  services/auth.ts      interface AuthService + implementação simulada (trocar pelo Supabase na Fase 2)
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

## Decisões tomadas nesta fase

Registradas nos próprios documentos:

- `prioridades.md` › "Decisões da Parte A": stack, blocos do Figma fora da Fase 1, abas "em breve", estatísticas, autenticação simulada, sem login social, recuperação de senha que não revela se a conta existe.
- `regras-do-univer25.md` › Privacidade: idade mínima declarada por **caixa de confirmação**.

## Pendências conhecidas

- **Fixture incompleta:** faltam os rankings individuais por semana de cada membro e o chart do grupo pronto, marcado como provisório. Também faltam itens da "Fixture inicial recomendada" que dependem deles (empate, item fora do top 25, semana vazia, membro com dados indisponíveis, empate resolvido por ordem alfabética).
- **Assets do Figma ainda não exportados:** o logo (hoje em texto), os avatares ilustrados (hoje iniciais sobre a cor) e os ícones (hoje Lucide, parecidos com os do Figma).
- **Textos provisórios na Landing:** tópicos "Dá pra voltar e ver" e "Quem dominou essa semana?" (marcados em `landing.ts`).
- **"Começar agora – é grátis":** vem do Figma, mas nenhum documento decide sobre gratuidade.
- **Body 4 da escala tipográfica:** o style guide diz "Black. 45"; usei 12px. Confirmar.
- **Sem tema claro e sem notificações:** os botões aparecem desabilitados. O link do Discord ainda não tem endereço.
- **Sem testes automáticos:** eles entram com o motor do chart (Parte B).

## Próximo passo

1. **Completar a fixture** em `src/data/fixtures/`: rankings individuais por semana (`UserWeeklyRanking`) para os membros dos dois grupos e o chart provisório (`GroupWeekChart`, com `provisional: true`). O resultado deve cobrir toda a lista "Fixture inicial recomendada" de `prioridades.md`. Expor tudo por `repository.ts`.
2. **Etapa 3, Dashboard e grupos** (`design/dashboard.jpeg`): grupo selecionado e resumo da semana, lista de grupos com indicação de rascunho, conexão com o Last.fm, criar grupo (data ajustada para a sexta-feira, tamanho 10/15/25, política) e entrar em grupo (código/link, avisos, convite inválido, lotado, entradas fechadas), limite de grupos, troca de usuário simulado (administrador, membro, não membro).
3. Depois, **etapa 4, tela de Grupo com Chart** (`design/grupo.jpeg`, `filtro ranking 1/2.jpeg`, `interação item - chart run.jpeg`).
