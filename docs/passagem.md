# Passagem

O que existe, onde está e qual é o próximo passo. Ler no início de cada sessão e atualizar ao fim de cada etapa.
Histórico detalhado no Git: até 29/11 em `git show 5c9df28:docs/passagem.md`; lotes L1 a L5 (29–30/11) em `git show 0c1bca0:docs/passagem.md`.

O Gabriel pede respostas curtas, poucos tokens e sem capturas desnecessárias.

## Para quem chega agora (10/12/2026)

Ler nesta ordem: este arquivo inteiro; `CLAUDE.md`; em `docs/regras-do-univer25.md`, as seções **Last.fm › API paga desde 01/12/2026** e **Conquistas › Proposta de sistema**; `docs/prioridades.md` só se for mexer em escopo. Histórico das decisões de 07 e 08/12 no Git (`git log --since=2026-12-07`).

## Estado atual (10/12/2026)

- **Produto no ar** (teste e produção): Fases 1 a 3, redesign, charts especiais, Almanaque (grupo **e perfil**), Match, Comparar, Exportar imagem (6 modelos) e **playlist do grupo no Spotify** (grupo, perfil e especial; 08–09/12; `SPOTIFY_*` no .env e na Vercel; tabelas só no teste). Modo claro retirado. "Meus grupos" no menu do avatar.
- **Last.fm parado desde 01/12:** toda leitura dá erro 33 (precisa de Pro na conta dona da chave). `LASTFM_SYNC_PAUSED = true` em `src/domain/constants.ts`: a rotina não abre nem fecha semanas e não chama o Last.fm; a faixa de aviso fica; a tela não promete nova tentativa. Decidido: continuar só com o Last.fm (sem ListenBrainz, Spotify ou importação). Aguardando partners@last.fm ou uma chave com Pro (um mês só já serve para recuperar as semanas).
- **Testes:** `npm test` = 424; tsc ok; lint ok nos arquivos do app (o `npm run lint` geral pega `.claude/worktrees`). Migrações no prod: as do repositório até `20261210130000_limite_playlist` (no banco aparece como `revisao_desempenho_rls`, com outro número de versão, como as anteriores).

## O que falta

**Lista de 11/12/2026 (fazer depois):**
- Com o Gabriel:
  1. Playlists: o perfil já tem nome e descrição (11/12). Falta decidir os do grupo e do especial, e a capa. Capa: JPEG até 256 KB; pode ser uma para todas, uma por tipo (grupo, perfil, especial) ou uma por playlist; precisa gerar o token do Spotify de novo com a permissão de enviar imagem.
  2. Rever textos do site, Termos e Privacidade (revendo).
  3. Modelos de imagem refeitos no Figma (11/12): https://www.figma.com/design/a54Tvcf4iCTZa4Y4ivCCC6/Untitled — 5 modelos, cada um em 1080×1920 e 1920×1080. **Feitos e aprovados em 11/12 (no ar; com as quatro cores)** com as fontes e cores do site: Resumo, Faixas, Capas (era Neon), Top 10 e Top 5 ×3 (`components/share/templates-semana.tsx`, peças em `share-parts.tsx`). Os antigos Perfil e Post e os formatos Feed e Quadrado foram apagados em 12/12 (só story e paisagem). Prévias geradas com `npx tsx` a partir de um script temporário em `scripts/` (apagado depois).
  4. Seletor de grupo no celular: logo menor no celular feito em 11/12 (`text-xl` no `Header`); provavelmente virá outro formato de logo.
  5. (Esperando) Ligar a proteção contra senhas vazadas no Supabase, se o plano permitir (Auth › Attack Protection).
- Com o Claude:
  0. **Revisão geral de 12/12:** feitos os ajustes rápidos (texto "da semana #N" no Compartilhar, prévia da imagem menor e presa no alto no celular, números das linhas do chart iguais em todas as linhas no tablet, degradê nas abas que não cabem) e a abertura na última semana com dados (ver regras › Semana que abre).
  0a. **Plano do tempo de carregamento (aprovado em 12/12):**
     - Medido no ar (prod, conta do Gabriel com 99 semanas): Dashboard com **51 pedidos, pronto em ~4,4–4,8 s** (18 pedidos de `user_ranking_entries` ~1,4 s; 13 de `items` ~1,6–2,3 s; `my_blocks` só no fim). No local (teste): 27 pedidos, ~1,3–1,8 s. Trocar de página por link não relê tudo; F5, link direto e toda ação (`refreshRemote`) releem.
     - Decidido: leve e instantâneo sem pesar; **corte por grupo** (todas as semanas do grupo aberto; por semana quebraria Chart Run, Almanaque e especiais); os meus rankings completos só no Perfil; **cache no aparelho** (apagar ao sair da conta); **funções novas no banco, se simples**; **esqueleto por bloco** enquanto carrega; sem meta de tempo fixa; Conquistas ficam como estão.
     - Etapas: 0 marcas de tempo (`u25:*` na Performance) ✔; 1 `my_blocks` na primeira onda e pedidos repetidos juntados (Feed, sino, totais das Conquistas) ✔; 2 itens num pedido só (`items_by_ids`, migração `20261212200000_itens_por_ids`, aplicada no teste e no prod em 12/12; no prod **sem backup**, por decisão do Gabriel: só cria uma função de leitura, não mexe em dados) ✔; extra: rankings sob demanda num carregamento só (`ensureRankings`; Conquistas no teste de 8 pedidos/~1 s para 5/~560 ms; regras iguais) ✔; 3 releitura parcial depois das ações (`refreshParts`: perfil, foto, capa, e-mail, privacidade, dados do grupo, recusar/cancelar pedido; tentar de novo relê só a sincronização; o que muda o acesso continua relendo tudo; conferido no teste: privacidade 2 pedidos, nome 3) ✔; 4 histórico inteiro da pessoa fora da leitura inicial: o Dashboard carrega da própria pessoa só a última semana com dados, a última fechada e as semanas dos outros (Match); o chart pessoal e o Almanaque do perfil pedem o resto ao abrir (`ensureUserHistory`, `data/use-history.ts`, esqueleto e erro com tentar de novo) ✔ (no ar, sem efeito no prod: os 2 grupos de lá estão em **rascunho**, e o chart do rascunho é calculado na hora com todos os membros nas ~100 semanas); 4b rascunho em duas partes: a leitura inicial não traz mais os rankings dos rascunhos; a tela abre (~1,1 s no prod) e o bloco do chart mostra esqueleto até eles chegarem (`useGroupCharts`: Resumo do Dashboard, abas Charts, Feed e Almanaque do grupo, Conquistas). Regras iguais: o chart só é calculado com tudo na memória ✔; 6 cache no aparelho (IndexedDB, `data/device-cache.ts`): a última leitura abre na hora na visita seguinte (teste: 76 ms) e a leitura nova chega por trás; as posições do cache são relidas quando a tela usa, no máximo uma vez por dia (pedido em 12/12; semana nova não espera, é lida na hora). No prod: tela em ~2,7 s na primeira visita e ~0,15 s nas seguintes. Só da mesma conta e da mesma versão do site; sair da conta apaga ✔ (no teste ficou o grupo "Rascunho medição", criado para medir; o principal voltou a ser o Teste Last.fm); 4 núcleo separado dos pesados (meus rankings só no Perfil); 5 charts por grupo, guardados entre páginas; 7 (se precisar) função que traz o grupo inteiro; 8 **Conquistas salvas no banco** (pedido do Gabriel em 12/12): calcular no servidor, com a mesma lógica de `domain/achievements.ts`, quando a semana fecha, e gravar o resultado; a tela lê pronto (1 pedido). Precisa de um script que calcula de uma vez as semanas que já existem, porque a rotina está pausada; se as regras mudarem na revisão das Conquistas, o mesmo script recalcula tudo. As de Feed (posts, comentários, reações) continuam somadas pelo banco na hora (já é 1 pedido leve).
     - Depois das etapas 0–2 (local, teste, 3 recargas): Dashboard **800–880 ms** (antes 1,3–1,8 s), 24 pedidos; Feed, sino e contagens sem pedido repetido; chart com nomes e capas conferido. No ar ainda não medido (falta enviar). Conquistas ainda fazem 4+4 pedidos ao abrir (ficam como estão).
     - Enviado em 12/12 (etapas 0–3). Backup do prod: o `.env` aponta para o teste; para o prod, usar a connection string do Session pooler do projeto prod (Connect › Session pooler, com a senha do banco), não o endereço https do projeto.
  1. **Plano das imagens (aprovado em 11/12, sem Spotify):** capas do Last.fm; o que faltar, do Deezer (as fotos de artistas já vêm do Deezer). Busca em rotina própria da Vercel (fora da rotina do Last.fm, que está pausada). O Spotify não é usado para imagens.
  2. Nome e descrição da playlist do grupo e do especial, e a capa, quando o Gabriel decidir.
  3. Conferir em 1440 px as telas que abrem sem login. O login no painel do navegador não funciona; o Gabriel confere Perfil, Feed, Almanaque e Configurações usando o site.
- Feito em 11/12: playlist criada pela conta Univerze no prod (na Vercel foram trocados o token, o Client ID e o Client Secret do Spotify); playlists de teste apagadas.

**Esperando o Last.fm voltar (não fazer antes):**
1. Trocar `LASTFM_SYNC_PAUSED` para `false` e conferir a fila (`npm run sync:rotina` no teste primeiro). A mesma troca faz voltar sozinho, na conexão do Last.fm (`ui/SyncStatus`), o que ficou escondido em 10/12: a mensagem de falha, o "Tentar novamente" e a barra de progresso. Desligar também a faixa do topo (`LASTFM_SERVICE_NOTICE.active = false` em `data/lastfm-messages.ts`). Conferir em seguida o Dashboard e a tela de Membros.
2. Semana fechada sem dados (27/11 no prod): adiado em 09/12 — haverá opção de refazer em caso de bug; detalhes quando o Last.fm voltar (`regras › Last.fm`).
3. Mudar a virada da semana para quinta às 21h (decidido; adiado para ter dados e comparar).
4. Conferir o perfil do Gabriel com o histórico e os gêneros completos; depois marcar o L5 em `prioridades.md`.
5. Convidar as pessoas: quem entra agora não traz histórico.

**Feito em 09/12 (enviado):** desempate único em **todos os charts** (pontos, plays, pico, semanas, nome; chart semanal do grupo e ranking individual usam pico e semanas até a semana anterior; especiais e ranking do membro no período usam os do período); sino em tempo real (migração `20261209222802_sino_tempo_real` aplicada no teste e no prod, com backup antes) e Feed relido a cada 20 s; "Criar playlist" também na janela de Exportar imagem (abaixo de 1024 px); o card Exportar acompanha a rolagem no grupo e no perfil (só ele, não a coluna); nome do grupo clicável no dashboard (`WeekSummary`, `GroupCard`); `vercel.json` trocou `crons` por `schedules` (alvo `path`, GET, mesmo horário UTC). Enviado em `06e4bf5`; backup do prod antes da migração em `backups/wxbgpcjhgzktysahhurx/2026-12-09T22-35-56-898Z.json`. O backup continua antes de toda migração no prod (o Gabriel perguntou se valia a pena; mantido em 09/12) (arquivo local, não ocupa o Supabase; o plano grátis não tem cópia automática).

**Revisão de 10/12 (enviada em `f922115`; não conferida nos sites depois do envio):** A1 `5bc29d2` (`/api/exportar` exige login; `services/authorized-fetch.ts` único; `ChartSidebar` e `coming-soon` apagados); A2 `46cdca2` (`startsInFuture` em `domain/group-rules`); A3 `e0fc730` (migração `20261210120000_revisao_desempenho_rls`: RLS com `(select auth.uid())` e índices; aplicada no teste e no prod em 09/12 às 23h, backup antes em `backups/wxbgpcjhgzktysahhurx/2026-12-09T23-18-32-164Z.json`). Parte B (visual): conexão do Last.fm sem aviso repetido e sem barra vazia enquanto pausado (ver "Esperando o Last.fm voltar"); "Poxa, nenhum dado" quebra a linha nos cards do Dashboard; frase do resumo some com 0 plays; busca do chart com "Buscar"; tokens `field-border` (bordas dos campos) e `error-400` (texto vermelho) para contraste. Fica: "senha vazada" no Supabase só existe no plano Pro; o nome do grupo cortado no seletor do celular, depois. Telas grandes divididas em 10/12 (`07667b8`: `profile/Profile*Card`, `ProfileDangerZone`, `Visited*`, `group/settings/`, `AlmanacParts`; aviso das Configurações em `ui/settings-feedback.ts`), conferidas só pelo build (a sessão do painel tinha caído). O `any` de `data/remote-store.ts` fica: os tipos do Supabase não deixam tipar.

**Pode fazer agora:**
0. **Playlist do Spotify** (grupo, perfil e especial; no ar desde 09/12; migração `playlist_spotify` no teste e no prod): conferir no site. **Lembrete [REVISAR]:** o Gabriel revê títulos e descrições das playlists com o site funcionando. Funcionando pela conta Univerze desde 11/12. O que dá para mudar (pedir no código, não no app do Spotify, porque o site reescreve nome e descrição a cada renovação): nome (hoje: o nome do grupo; o da pessoa; "Grupo – Especial"), descrição (`domain/spotify-playlist.ts`, até 300 caracteres; hoje "Semana 5 / 28/11 – 04/12/26 / O top 25 de Ana, Bia e Caio") e capa (hoje a colagem automática do Spotify; capa própria precisa de um JPEG até 256 KB e de gerar o token de novo com a permissão de enviar imagem). Apagar as playlists "TESTE –" da conta do Gabriel no Spotify.
1. **Conquistas:** já estão no ar (outra sessão, 08/12: `domain/achievements.ts`, `data/achievements.ts`, `components/group/Achievements.tsx`; Feed pela função `achievement_feed_totals`). **Decidido em 09/12: ficam como estão, sem mexer e sem voltar para "Em breve"; só serão revistas mais tarde** (o Gabriel vai pensar num sistema próprio). Na revisão: nomes e números (Eclético com 16 gêneros não chega a 15/25), Maratona, pontos pelo nível atual, conquistas novas, desempenho da primeira carga.
2. **Imagens exportadas:** o Gabriel vai mandar os modelos no Figma; copiar fielmente em `components/share/`.
3. **Revisão geral:** feita em 10/12 (ver acima), conferida só em 375 px. Falta olhar em 1440 px e as telas de Perfil, Feed, Almanaque e Configurações.

**Mais tarde:** textos e Termos/Privacidade (o Gabriel revisa todos), domínio e e-mail próprio, rotina do rascunho parado, Pódio da semana e Bolão do #1 (ver `prioridades.md`).

**Pequenos achados:** imagem exportada de semana sem dados resolvida em 10/12 (a janela mostra "Sem imagem para esta semana"; `hasShareRows` em `domain/share-image`). Falta: nome do grupo cortado no seletor do topo no celular (não cabe sem mudar o cabeçalho; o Gabriel decide: logo menor no celular ou outro formato). (O card Exportar continua só a partir de 1024 px, de propósito; no celular a playlist e a imagem ficam na janela de Compartilhar, desde 09/12.)

**Agendador:** o "Run" do Vercel Schedules respondeu em 252 ms em 09/12 (rápido porque o Last.fm está pausado: a rotina não abre nem fecha semanas).

**Não conferido na tela (09/12, o login no teste foi bloqueado na sessão):** sino chegando na hora; Feed se relendo; card Exportar acompanhando a rolagem no grupo e no perfil; playlist na janela de Compartilhar no celular; nome do grupo clicável no dashboard. Conferir em 1440 e 375 px.

## Para analisar depois (indeciso ou sem funcionar por completo)

Lista única para a próxima rodada; o detalhe de cada regra fica em `regras-do-univer25.md`.

- **Playlists do Spotify (09/12):**
  - `[REVISAR]` títulos e descrições (grupo, perfil, especial).
  - Botão da semana antiga (decidido em 10/12): fica ativo com "Abrir playlist da semana mais recente" e abre a playlist da semana mais recente (a tela manda as músicas dela, não as da semana vista). Perfil e especial ficam sempre ativos.
  - Erro em 11/12 no prod: "auth refresh: 400" (o Spotify recusou o `SPOTIFY_REFRESH_TOKEN` da Vercel; o do `.env` funciona, conta "Univerze"). O Gabriel cola de novo o valor e republica.
  - Dona das playlists: desde 10/12 a conta "Univerze" (token novo no `.env` conferido; na Vercel o Gabriel trocou). A tabela `spotify_playlists` já estava vazia no teste e no prod. Falta testar o clique logado no site de teste.
  - Não testado no site: o clique logado (grupo, perfil e especial). Testado só pelo servidor, com a semana 99 do prod (25 de 25 achadas).
  - Logo do Spotify no botão: feito em 10/12 (`ui/SpotifyIcon`, na cor do texto do botão).
  - Limite de um pedido a cada 10 s por pessoa (10/12, `claim_playlist_request`, migração `limite_playlist` no teste e no prod, backup antes em `backups/wxbgpcjhgzktysahhurx/2026-12-11T02-19-40-084Z.json`): resolve o clique duplo; dois membros diferentes ao mesmo tempo ainda podem criar em dobro (raro).
  - A lista de músicas vem da tela; o servidor confere membro, semana e catálogo. Num grupo iniciado daria para ler o chart do banco.
  - Apagar as playlists "TESTE –" da conta do Gabriel.
- **Conquistas:** ficam como estão até a revisão (ver item 1 acima e `regras › Conquistas`).
- **Last.fm:** tudo em "Esperando o Last.fm voltar".

## Ambientes

- **Teste:** https://univer25-teste.vercel.app (Vercel, GitHub `gobruel/novouniverz25`, branch `main`; cada envio publica) + Supabase `univer25-test`. Variáveis `NEXT_PUBLIC_` só valem depois de um novo deploy.
- **Produção:** https://novouniverz25.vercel.app (Vercel `novouniverz25`, mesmo GitHub e branch `main`) + Supabase `univer25-prod` (us-west-2). Dados reais. Backup antes de cada migração: `SUPABASE_DB_URL=<PROD_SUPABASE_DB_URL> npm run db:backup`.
- **Banco no `.env`:** `SUPABASE_DB_URL` = teste, `PROD_SUPABASE_DB_URL` = prod (porta 5432; senha com caractere especial vai codificada). Migração nova: primeiro no teste, depois backup e a mesma migração no prod.
- **Os dois sites só mudam com `git push`** (em 30/11 havia 28 commits sem envio; os sites estavam no `8a64307`).
- **Contas de teste:** `<usuário do Last.fm>@univer25.test` (lista em `lastfm-teste/grupo.local.json`, fora do Git), senha em `TEST_ACCOUNT_PASSWORD` (`.env`). Grupo "Teste Last.fm" em `/grupo/teste-lastfm`.
- **Comandos:** `npm run db:backup` (antes de toda migração em produção), `npm run sync:rotina`, `npm run lastfm:ligar-teste -- <usuários>` (com `SYNC_HISTORY_WEEKS=5`), `npm run grupo:teste -- <sexta> <usuários>`, `npm run db:conferir` (12 conferências de acesso).

## Como rodar

```
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção (precisa do .env com o Supabase)
npm run start      # serve o build (o painel do navegador tem a configuração "prod", porta 3005)
npm run lint
npm test           # Vitest
npx tsc --noEmit
```

- O modo simulado saiu em `68842b9` (`NEXT_PUBLIC_DATA_MODE` não faz mais nada): conferir telas pede login.
- O Next só permite um `next dev` por pasta; outra sessão pode já ter um rodando. Para conferir o visual com certeza, usar build + "prod".
- Rota dinâmica presa em "Abrindo…": deixar o painel do navegador visível ou navegar por dentro do app. Preso no dev depois de um build: parar o dev e apagar `.next/dev`.
- Stack: Next.js 16 (App Router), TypeScript, Tailwind 4, Supabase, `lucide-react`. Ler `AGENTS.md`; a documentação do Next fica em `node_modules/next/dist/docs/`.

## Onde está cada coisa

```
src/
  app/          rotas (uma pasta por rota); globals.css com tokens e escala tipográfica
  components/   ui/ (componentes reutilizáveis), layout/, auth/, dashboard/, group/, profile/, support/, legal/
  domain/       regras puras com testes em domain/__tests__ (motor do chart, semanas, especiais, social, notificações…)
  data/         repository.ts (único acesso aos dados para as telas), store.ts + remote-store.ts (Supabase),
                leitura por tela (group-chart, personal-chart, special-charts, social, feed, notifications…)
  services/     chamadas ao Supabase e ao Last.fm usadas pelas telas
  server/       só no servidor: lastfm/, sync/ (fila e rotina), images/ (Deezer)
supabase/       migrations/ e tests/ (testes do banco)
```

## Convenções

- Tokens de cor no `@theme` de `globals.css`; escala `text-display`, `text-h1`…`text-h4`, `text-body1`…`text-body4`, `text-label1`…`text-label3`. Texto mínimo 12 px. Bordas de campo em `border-field-border` e texto vermelho em `text-error-400` (contraste; o `error-500` fica para bordas e fundos). Rotas do servidor chamadas com `authorizedFetch` (`services/authorized-fetch.ts`).
- Open Sans só nos títulos de destaque (`font-display`); o resto em Geist; datas, números e metadados em Geist Mono. Botões em peso 500.
- Dados fixos em `src/data/`, limites em `src/domain/constants.ts`; regra pura em `domain/`, leitura em `data/`, tela em `components/`.
- Chart do grupo iniciado = chart gravado e congelado pelo servidor; rascunho = calculado pelo motor.
- Estados da tela de Grupo: carregamento, erro, sem histórico, indisponível, sem resultados, grupo privado, inexistente, semana em fechamento.
- `Popover` recebe a largura pela prop `width` (o `cn` não mescla classes conflitantes do Tailwind).

## Pendências conhecidas

- Assets do Figma não exportados: logo (em texto), avatares ilustrados, ícones (Lucide).
- Termos e Privacidade provisórios até a revisão jurídica (LGPD).
- Não conferidos: agendador diário na Vercel (desde 09/12 é Vercel Schedules: projeto › Schedules › "sync-rotina" › Run, nos dois projetos; no plano grátis o horário varia até 15 min; em 09/12 aparecia "No Schedule Runs Found", normal antes da primeira execução às 00h05 de Brasília) e e-mails do Supabase com o endereço novo.
- Técnicas, se pesar: leitura das posições da própria pessoa (~2,4 s com 99 semanas); ritmo da fila entre instâncias.
