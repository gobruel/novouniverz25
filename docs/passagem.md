# Passagem

O que existe, onde está e qual é o próximo passo. Ler no início de cada sessão e atualizar ao fim de cada etapa.
Enxugado em 29/11/2026: o histórico das sessões (Fases 1 a 3, Testes 1 a 19 do redesign) está no Git: `git show 5c9df28:docs/passagem.md`.

## Estado atual (29/11/2026)

- **Produto:** Fases 1 a 3 prontas no ambiente de teste; redesign (Testes 1 a 19) já no `main`. Todas as pendências do redesign, dos charts especiais e de Conquistas foram decididas em 29/11 (`regras-do-univer25.md`).
- **Feito em 29/11:** 1. Match por plays (plays em comum ÷ total); 2. Comparar (`9213ba0`); 3. Charts especiais com dados reais (`f50d4d6`): regra pura `domain/special-charts.ts`, tela Especial com Mensal, Meio e Fim de ano, aviso "sai em dd/mm" até o fim do período.
- **Testes:** `npm test` = 372; tsc, lint e build ok.

## Próximo passo (um item por vez, com o ok do Gabriel)

1. **Completar o especial** (pedido em 29/11). Feito (`cf279dd`): mesmo `ChartRow` sem Chart Run, lateral (gêneros, Match, ouvintes, exportar) somando o período (Match do período: plays de cada membro somados nas semanas, `mergeRankings`). Falta:

   - FEITO: interação e aviso no sino (migração `20261129200000_charts_especiais.sql`, aplicada no `univer25-test` em 29/11; `?especial=<período>` abre o especial). Compartilhar e playlist com o nome e o período do especial (MVP; a imagem ainda vai ser redesenhada).

2. **Almanaque com dados reais:** FEITO (regra pura `domain/almanac.ts` com testes, leitura `data/almanac.ts`, tela `AlmanacTab`; prévia apagada). Conferido em 1440/375. Depois (29/11): Reinado a partir de 2 semanas, Estreias com seletor de posição ("Todas" por padrão; por plays da semana), tabela com detalhe e links para a semana, 25 por página. Estreias com coluna Posição; semanas como "S5" (até 3 e "+N").
3. **Conquistas:** FEITO. A aba (grupo e perfil) e o cartão "Últimas conquistas" mostram "Em breve"; prévia apagada.
4. **Exportar:** FEITO. Link curto `/grupo/<grupo>?semana=5` (número da semana; o ID antigo continua valendo) com título e descrição na prévia ao colar (sem nome do grupo, que é privado; imagem fica para depois). Card e janela Compartilhar só com "Copiar link"; imagem e playlist "em breve" (a janela de imagem e a de playlist saíram do código).
5. **Prévias:** FEITO (29/11). Não sobrou dado nem componente de prévia; saíram só os comentários "teste do redesign" e dois `[DECIDIR]` já decididos (aba Charts do perfil, chave artista + título). Os dados fictícios do modo simulado ficam.
6. **Frases do Match:** FEITO (29/11). Faixas baixadas com os dados reais do teste (mediana 5%, máximo 35%): 0–4, 5–9, 10–19, 20–34, 35+ (regras › Match). Conferido no build com login: grupo em 1440 (4% e pares 0–7% com as frases certas) e perfil em 375 (sem rolagem lateral).
7. **Lançamento:** L1 FEITO (29/11): `server-only` em `src/server` (scripts com `--conditions=react-server`), limite de 1 pedido por minuto no `/api/sync/acordar` (migração `20261129230000_limite_acordar.sql`, aplicada no `univer25-test`; 60 s decidido pelo Gabriel), cabeçalhos em `next.config.ts` (CSP completa só relatando; sem violações em Landing, Grupo, Feed e Perfil), `npm audit` limpo, advisors sem nada novo (falta o Gabriel ligar a proteção de senha vazada no Supabase). L2 FEITO (29/11): textos em `src/data/legal-texts.ts` (rascunho para o advogado; "[Logo logo]" marca o que falta: responsável, países dos serviços, como pedir troca de senha, pedidos da LGPD, foro), `MIN_AGE = 18`, teste `src/data/__tests__/legal-texts.test.ts`; conferido no build em 1440/375. Exclusão: o texto promete "em até 30 dias" (hoje é imediata). L3 FEITO (29/11): gêneros seguem em lotes até acabar (a rotina chama outra rodada enquanto avança; antes eram 60 por dia), fotos já vinham na hora; `npm run db:backup` e `db:restaurar` (passo a passo em prioridades › decisão B; [reverificar] no `univer25-test` com o `SUPABASE_DB_URL`); custos conferidos (Supabase Free sem backup para baixar e pausa por 7 dias sem atividade). L4 FEITO (30/11), com sunpyre, venuskimura e Pocpisadeira no build com o `univer25-test`. OK: criar grupo (avisos de data e tamanho, confirmação, código gerado), página do convite, convite pelo @, Aceitar e Recusar no sino, pedido de amizade e aviso, menu "Amigos", denúncia gravada, post com item do chart e @menção (aviso chegou), editar post, comentário com @menção, apagar grupo pela Configuração, Feed e Configuração em 375 sem rolagem lateral. Corrigido: editar comentário não punha o foco no campo (o botão some e o foco se perdia; sem mouse não dava para salvar). Limpeza feita (grupo, amizade, denúncia, avisos e comentário de teste apagados). Depois: "Carregar mais" (21 posts de teste, apagados), prévia do link da semana (título "Semana #N · UNIVER25", sem o nome do grupo), volta do Last.fm sem autorizar (mensagem de "negado"; sem pedido válido volta para o Dashboard com "expirado"), teclado (foco visível, diálogo recebe o foco, Esc fecha e devolve o foco). A carga presa em "Abrindo…" só aconteceu com o painel do navegador escondido. L5 EM ANDAMENTO (30/11): 23 migrações no `univer25-prod` (advisors iguais ao teste, senha vazada ligada), variáveis na Vercel, backup e restauração conferidos no teste (`session_replication_role` aceito). Corrigido: o histórico passava de 60 s na Vercel e parava (migrações `20261130230000_sync_em_rodadas.sql` e `20261130233000_fila_retoma_rapido.sql`: rodadas de até 5 min encadeadas, o trabalho para entre semanas e volta para a fila sem erro; trabalho parado há 6 min volta para a fila; a tela acorda a fila a cada 2 min enquanto sincroniza). Depois (30/11): a tela não acordava a fila (a aba aberta antes do deploy rodava o código antigo, e o corte de 3 s na chamada da rotina podia derrubar a rodada). Agora `/api/sync/rotina` responde 202 na hora e trabalha em `after()` (`src/server/sync/routine-round.ts`), o `wakeSync` não corta a chamada e registra falhas, e o `useSyncPolling` fica no `SessionGate` (qualquer tela logada). "Usar foto do Last.fm": a foto estava gravada no prod; erro não reproduzido; agora mostra "sem foto" e falha ao reler a tela não vira erro. Subtítulos do Dashboard em Body 1 Regular. Gêneros do prod em 0 até o histórico terminar (vêm depois da fila). Conferido na produção (24c2852, 30/11 23:37): a tela logada chamou o acordar (200, "[acordar] aceito"), o histórico parado por erro 8 do Last.fm voltou a rodar sozinho (66 → 71 semanas) e "Usar foto do Last.fm" respondeu 200. Falta: conferir o perfil depois que o histórico e os gêneros terminarem, a confirmação de e-mail voltando para o cadastro (Redirect URLs do prod com `https://novouniverz25.vercel.app/**`) e subtítulos do Dashboard ("Oi, nome" e "Escolha um grupo") com peso mais leve. `prioridades.md` › Checklist do lançamento do teste (6 a 8 pessoas, nome UNIVER25, sem e-mail, sem planos pagos, idade 18). Lotes L1 segurança → L2 Termos/Privacidade/idade → L3 prontidão → L4 ensaio geral → L5 produção. Antes: o Gabriel faz os passos dele do checklist.

O Gabriel pediu para gastar poucos tokens: respostas curtas, sem capturas desnecessárias.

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
