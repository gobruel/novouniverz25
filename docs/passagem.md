# Passagem

O que existe, onde está e qual é o próximo passo. Ler no início de cada sessão e atualizar ao fim de cada etapa.
Histórico detalhado no Git: até 29/11 em `git show 5c9df28:docs/passagem.md`; lotes L1 a L5 (29–30/11) em `git show 0c1bca0:docs/passagem.md`.

O Gabriel pede respostas curtas, poucos tokens e sem capturas desnecessárias.

## Estado atual (02/12/2026)

- **Produto pronto e no ar** (teste e produção): Fases 1 a 3, redesign, charts especiais, Almanaque, Match por plays, Comparar, Exportar por link e por imagem (6 modelos, 02/12). Conquistas e playlist mostram "Em breve".
- **Lançamento do teste fechado** (6 a 8 pessoas; `prioridades.md` › Checklist): L1 segurança, L2 Termos/Privacidade/idade 18, L3 prontidão (backup, gêneros em lotes, custos) e L4 ensaio geral feitos. L5 produção quase pronto: 24 migrações no `univer25-prod`, variáveis na Vercel, push feito.
- **Sincronização:** rodadas de até 5 min encadeadas; `/api/sync/rotina` responde 202 e trabalha em `after()` (`src/server/sync/routine-round.ts`); trabalho parado há 6 min volta à fila; o `useSyncPolling` (no `SessionGate`) acorda a fila a cada 2 min enquanto sincroniza. Conferido na produção em 30/11 com a conta do Gabriel.
- **Ajustes de 01/12** (Chart Run menor, banner do perfil, especiais e música do Last.fm no perfil, convite sem login, Almanaque refeito, celular, seletor de período, Feed com 10 posts, anexo do Almanaque): enviados em 01/12; build ok.
- **Last.fm bloqueado (01/12):** erro 33 "Pro Required" em toda leitura com chave gratuita; a sincronização está parada. Fila pausa 6 h por erro 33 e há uma faixa de aviso (`LASTFM_SERVICE_NOTICE`). Aguardando resposta do partners@last.fm.
- **Ajustes de 02/12** (erro 33, login com limite de tentativas/senha fraca/reenvio da confirmação, exportar imagem, aba Membros no formato de Amigos (admin primeiro, depois por entrada, sem plays), Compartilhar do perfil, modo claro Névoa): enviados em 02/12.
- **Migração `20261201120000_anexo_almanaque.sql`:** aplicada no teste e no prod em 01/12 (backup dos dois antes). 25 migrações no prod.
- **Testes:** `npm test` = 395; tsc e lint ok.

## Próximo passo

Fase de ajustes: o Gabriel testa a plataforma e traz bugs e melhorias, um por vez.
Pendências do L5: conferir o perfil do Gabriel depois que o histórico e os gêneros terminarem; confirmação de e-mail voltando para o cadastro (Redirect URLs do prod com `https://novouniverz25.vercel.app/**`). Depois, marcar o L5 em `prioridades.md`.
Enviado até `6959117` (03 a 08/12: Membros em cartões; cards do Feed com semana no topo e abrindo o chart no item; artista no card do Spotify, migração `20261203120000_artista_spotify.sql` em teste e prod; landing redireciona logado na hora; Chart Run opção A com clique e faixa da semana; banner dos especiais testado e retirado).
Last.fm: erro 33 em todos os métodos de leitura desde 01/12 (investigado em 07/12, ver regras › Last.fm › API paga).
Foto de perfil enviada pela pessoa: feita em 02/12 (migração `20261202120000_foto_de_perfil.sql` no teste e no prod, backup antes). 27 migrações no prod.
Decisões de 08/12: só Last.fm (sem ListenBrainz nem importação); sincronização parada por `LASTFM_SYNC_PAUSED` (rotina responde `paused`), aviso mantido; virada na quinta 21h adiada até o Last.fm voltar; recorde "mais itens no chart" retirado. Em aberto: Editar chart (botão Atualizar e desempate por semanas) e refazer ou não a semana de 27/11 do prod, que fechou vazia. Cron Jobs da Vercel obsoleto: migrar para Schedules (pendente).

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

- Tokens de cor no `@theme` de `globals.css`; escala `text-display`, `text-h1`…`text-h4`, `text-body1`…`text-body4`, `text-label1`…`text-label3`. Texto mínimo 12 px.
- Open Sans só nos títulos de destaque (`font-display`); o resto em Geist; datas, números e metadados em Geist Mono. Botões em peso 500.
- Dados fixos em `src/data/`, limites em `src/domain/constants.ts`; regra pura em `domain/`, leitura em `data/`, tela em `components/`.
- Chart do grupo iniciado = chart gravado e congelado pelo servidor; rascunho = calculado pelo motor.
- Estados da tela de Grupo: carregamento, erro, sem histórico, indisponível, sem resultados, grupo privado, inexistente, semana em fechamento.
- `Popover` recebe a largura pela prop `width` (o `cn` não mescla classes conflitantes do Tailwind).

## Pendências conhecidas

- Assets do Figma não exportados: logo (em texto), avatares ilustrados, ícones (Lucide).
- Termos e Privacidade provisórios até a revisão jurídica (LGPD).
- Não conferidos: agendador diário na Vercel (Settings › Cron Jobs › Run) e e-mails do Supabase com o endereço novo.
- Técnicas, se pesar: leitura das posições da própria pessoa (~2,4 s com 99 semanas); ritmo da fila entre instâncias.
