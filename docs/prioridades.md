# Prioridades de implementação — versão revisada

## Princípio geral

O produto deve ser desenvolvido em camadas. A interface pode começar com dados fictícios, mas os dados fictícios precisam usar o mesmo formato que será usado pelo Last.fm. O motor de cálculo deve ser independente da interface, do Supabase e da fonte dos dados.

A primeira entrega não precisa conter todas as funções sociais do protótipo. Ela precisa provar que o fluxo principal funciona: um grupo recebe dados musicais, o sistema fecha uma semana, calcula um chart e permite consultar o resultado com clareza.

As regras decididas estão em `regras-do-univer25.md`. Este arquivo trata de ordem e escopo.

## Decisões das Fases 1 e 2 (histórico do plano em `git show c3fdbb7:docs/prioridades.md`)

### Parte A (26/11/2026)

- **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS.
- **Blocos do Figma fora da Fase 1** (Mix de gêneros, Match do grupo, Maiores ouvintes, playlist, exportação, contador "Próxima Atualização"): não aparecem na Fase 1 ou aparecem só como espaço reservado, sem dados.
- **Abas Feed, Conquistas e Membros:** visíveis, mas desabilitadas ou com estado "em breve".
- **Estatísticas da semana e do Dashboard:** só as que aparecem no Figma e já têm regra (estreias, subidas, saídas, semanas, plays).
- **Autenticação:** simulada na Parte A, com usuário fictício trocável entre administrador, membro comum e não membro.
- **Login social:** os botões Google, Spotify e Apple do Figma não aparecem. Google está adiado e Spotify/Apple não constam nas regras (só Last.fm).
- **Recuperação de senha:** sempre mostra "E-mail enviado", mesmo se o e-mail não existir, para não revelar quem tem conta.
- **Textos da Landing** (26/11/2026): ficam como estão, incluindo os tópicos "Dá pra voltar e ver" e "Quem dominou essa semana?".
- **Gratuidade** (26/11/2026): o "Começar agora – é grátis" continua.
- **Amigos, perfil visitado e balão de interação na Parte A** (26/11/2026, antecipados da Fase 3 a pedido):
  - **Amizade por pedido + aceite.** "Adicionar amigo" envia um pedido; vira amizade quando a outra pessoa aceita. A aba Amigos do perfil mostra os pedidos recebidos (Aceitar/Recusar), os enviados (Cancelar) e os amigos ("Amigo desde", "Visitar").
  - **Perfil visitado só para quem divide um grupo ativo ou é amigo.** Os demais veem nome, @ e "Adicionar amigo". As opções de privacidade continuam na Fase 3.
  - **Balão de interação do item: só o visual.** Botão redondo ao lado dos números e painel "Interação" com reações e comentários da fixture; reagir e enviar ficam desabilitados.
  - **Trocar e-mail: simulado.** Troca na hora e avisa que um link de confirmação foi enviado.
- **Perfil pessoal na Parte A** (26/11/2026): entra agora, com dados fictícios. O chart pessoal é o ranking semanal da própria pessoa (top 25) e **não mostra Pontos**, porque pontuação só existe no chart do grupo. Acesso pelo **menu do avatar** (Perfil e Sair). A Configuração tem Last.fm, Editar perfil e Excluir conta; as opções de privacidade continuam na Fase 3.

### Fase 2 (27/11/2026)

- **Ordem:** primeiro contas, perfis, grupos, membros, ciclo de vida, regras de acesso e testes de permissão; o Last.fm entra depois.
- **Ambientes:** dois projetos no Supabase, um de teste e um de produção. O `.env` desta máquina aponta só para o de **teste**; as chaves de produção ficam só na hospedagem.
- **Migrações versionadas** em `supabase/migrations/`. Os testes de permissão rodam com o PGlite (um Postgres dentro do Node), aplicando as mesmas migrações, sem Docker e sem internet.
- **Alterações pelo banco:** o navegador só lê (com as regras de acesso); toda alteração passa por funções do banco que conferem permissão e limites de uma vez (evita, por exemplo, duas entradas ao mesmo tempo na 20ª vaga).
- **Limites:** `src/domain/constants.ts` é a fonte; o banco tem `app_limits()` com os mesmos valores e um teste falha se os dois divergirem.
- **Modo simulado continua:** sem as chaves do Supabase no `.env`, o app roda com o banco simulado da Parte A.
- **Hospedagem (decidido em 27/11/2026):** Vercel, plano gratuito (Hobby, sem fins comerciais, como o UNIVER25). O ambiente de teste usa o projeto `univer25-test` do Supabase. Cada envio para a branch `main` publica.
- **Rotina do Last.fm sem agendador frequente (decidido em 27/11/2026):** o agendador gratuito da Vercel chama `/api/sync/rotina` **uma vez por dia** (~00h05 de Brasília; na sexta, abre a semana). Fora isso, sob demanda: conectar o Last.fm e "Tentar novamente" acordam a fila na hora, e a rotina chama a si mesma até a fila esvaziar. Efeito: nova tentativa de falha temporária acontece no próximo gatilho (no máximo um dia depois, ou pelo "Tentar novamente").
- **Confirmação de e-mail:** o fluxo existe no app, mas está **desligada no projeto de teste** (o envio gratuito do Supabase só manda para a equipe do projeto e no máximo **2 e-mails por hora no projeto inteiro**, somando confirmação e recuperação; erro 429 `over_email_send_rate_limit`; conferido na documentação do Supabase em 27/11/2026). **Fica desligada por enquanto (27/11/2026)**; só liga com SMTP próprio. Por isso o "Reenviar confirmação" também fica para depois. **Atualizado em 28/11/2026:** no teste com usuários reais (6 a 8 pessoas) continua desligada, sem e-mail próprio; serviço de envio, domínio e confirmação ligada voltam antes de abrir ao público (ver Até o lançamento e depois). Sem ela, alguém pode criar conta com o e-mail de outra pessoa.

## Ideias para depois (anotadas em 28/11/2026)

**Adiado:** pedidas pelo Gabriel para não esquecer; nada disso entra sem decidir antes (as que mexem em regra viram `[DECIDIR]` em `regras-do-univer25.md` quando chegar a hora).

- **Comentários do item mais limpos:** sem data e hora em cada linha; só o texto, um abaixo do outro; a hora aparece ao passar o mouse (e para leitor de tela); "editado" discreto; Editar e Apagar (e Denunciar) num menu "⋯" no canto.
- **Feed, detalhes:** trocar o texto da caixa "Escrever um comentário" por algo como "Escreva algo para o grupo" (é um post); post sem reações mostra um "+ Reagir" discreto só ao passar o mouse.
- **Novos anexos no Feed** (além do item do chart e do Spotify):
  1. **Bolão do #1:** post-enquete "Quem vai ser o #1 da semana que vem?" com 2 a 4 itens; quando o chart fecha, mostra quem acertou. Precisa de regras (prazo para votar, empate, item que sai do top).
  2. **Pódio da semana:** card com o top 3 de uma categoria.
  3. **Trajetória de um item:** o Chart Run num card ("subiu 8 posições em 3 semanas").
  4. **Meu top da semana:** o #1 pessoal de cada categoria.
  5. **Links de outros serviços:** Deezer, YouTube, Apple Music, com o mesmo cuidado do Spotify (só o domínio oficial, título e capa pelo servidor).
- Recomendação de prioridade: Bolão do #1 e Pódio da semana.
- **Chart Run** (anotado em 28/11/2026): revisar cores, tamanho e disposição; no produto está estranho. Analisar junto antes de mexer.
- **Abrir o perfil pela foto** (anotado em 28/11/2026): conferir se toda foto de perfil (avatar) leva ao perfil da pessoa (chart, membros, Feed, atividade, notificações, comparação do Match) e corrigir onde não levar.

## Até o lançamento e depois (plano de 28/11/2026, decisões do Gabriel no mesmo dia)

**Nada aqui está implementado.** "Lançar" = o **teste com usuários reais**: **6 a 8 pessoas convidadas, por algumas semanas**, com o nome UNIVER25, sem divulgação e sem planos pagos. Abrir ao público é outro passo, depois deste.

### Checklist do lançamento do teste

Ler esta lista na sessão de migração. Marcar cada item com a data quando terminar.

**Gabriel (sem código):**

- [ ] Rodar o cron na Vercel (Settings › Cron Jobs › Run em `/api/sync/rotina`; 401 = `CRON_SECRET` faltando ou curto).
- [ ] A dona do perfil com histórico oculto cria conta e autoriza o Last.fm (se a autorização não ler o histórico, vale a decisão 9).
- [ ] Mandar os Termos e a Privacidade do L2 para o advogado.

**Sessões de código (uma cada, nesta ordem):**

- [x] (29/11/2026) **L1 — Segurança:** `server-only`, limite do `/api/sync/acordar`, cabeçalhos de segurança, advisors do Supabase, `npm audit`.
- [ ] **L2 — Termos, Privacidade e idade:** textos reais para o advogado; idade mínima de 18 anos no cadastro.
- [ ] **L3 — Prontidão:** gêneros e fotos completos sem esperar semanas; backup manual com passo a passo (decisão B); custos e limites conferidos.
- [ ] **L4 — Ensaio geral** no ambiente de teste, com 2 ou 3 contas, de todos os fluxos que nunca foram vistos na tela.
- [ ] **L5 — Migrar para produção** (sessão "Migrar para lançar" de `passagem.md` › Próximas sessões, com o checklist de lá). Depois dela, convidar as pessoas.

O redesign é um teste em branch separado e **não bloqueia** o lançamento.

### O que muda por não ter e-mail no teste (decidido em 28/11/2026)

- **Confirmação de e-mail continua desligada.** Risco aceito: alguém pode criar conta com o e-mail de outra pessoa. Com 6 a 8 convidados conhecidos, o risco é pequeno.
- **"Esqueci a senha" não funciona para os convidados.** O envio do Supabase só manda para quem é da equipe do projeto (e no máximo 2 por hora). Se alguém esquecer a senha, o Gabriel troca no painel do Supabase (Authentication › Users) e passa a senha nova por mensagem. Avisar os convidados disso.
- **Sem domínio, sem Resend e sem canal de contato.** O endereço será novouniver25.vercel.app (decisão A).
- Antes de abrir ao público, os três voltam: domínio, e-mail próprio e confirmação ligada.

### Os lotes em detalhe

**L1 — Segurança.**
- Objetivo: fechar as pendências de segurança antes de ter dados reais.
- Arquivos: `src/server/**` (`import "server-only"`; para os scripts `tsx` que usam esses módulos, testar `--conditions=react-server` antes de separar código), `scripts/*.mts`, `package.json`; `/api/sync/acordar` com limite por pessoa (função do banco que grava o último pedido; nova migração); `next.config.ts` (CSP, `frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`); revisão das rotas `api/conta`, `api/feed/spotify`, `api/lastfm/*`, `api/sync/*`.
- Riscos: a CSP bloquear imagens do Last.fm, do Deezer e do Spotify, ou o Supabase (começar só relatando); `server-only` quebrar os scripts.
- Testes: limite do acordar no banco (dentro e fora do prazo, sem login); scripts `sync:rotina` e `lastfm:ligar-teste` rodando; `tsc`, lint, `npm test`, build; console sem erro de CSP em Landing, Grupo, Feed e Perfil.

**L2 — Termos, Privacidade e idade.**
- Objetivo: textos reais para o advogado revisar; cadastro com 18 anos.
- Arquivos: `src/app/termos`, `src/app/privacidade`, `components/legal/LegalPage.tsx`, textos em `src/data`, `MIN_AGE` em `domain/constants.ts` e o cadastro.
- O texto precisa dizer: quem é o responsável, que dados são guardados e por quê, quem mais os processa (Supabase, Vercel, Last.fm, Deezer, Spotify), que ficam fora do Brasil, que ficam até a pessoa apagar a conta, como exportar e apagar, e que é uma versão de teste.
- Riscos: Claude não é advogado (por isso a revisão); prometer algo que o sistema não faz (conferir cada prazo contra as regras e o banco); contato "Em breve" (decisão C).
- Testes: conteúdo (operadores citados, prazos iguais às constantes); cadastro com a idade; leitura em 1440px e 375px.

**L3 — Prontidão.**
- Objetivo: o sistema aguentar o grupo sem alguém olhando.
- Arquivos: `src/app/api/sync/rotina/route.ts` e `server/sync/routine.ts` (continuar as rodadas enquanto houver artista sem gênero ou foto, no ritmo da fila; hoje são 60 por rodada, e um grupo novo tem uns 1.000 artistas); script de backup em `scripts/` e o passo a passo para o Gabriel (decisão B); os números da tabela de custos conferidos na documentação.
- Riscos: mais funções da Vercel e pedidos ao Last.fm e ao Deezer.
- Testes: a rotina para quando não há mais nada e respeita o prazo; restaurar o backup num banco vazio; Mix completo depois de ligar uma conta nova no teste.

**L4 — Ensaio geral no ambiente de teste.**
- Objetivo: usar com 2 ou 3 contas os fluxos que nunca foram vistos na tela: convite enviado, Aceitar e Recusar no sino, avisos de amizade, menu "Amigos", denúncia enviada, @menção no sino, editar post e comentário, item do chart anexado, "Carregar mais", gerar código de fato, prévia com Top 1, criação de grupo, Configuração e modais, volta do Last.fm sem autorizar, a carga presa em "Abrindo o grupo…" (aconteceu uma vez). Em 1440px e 375px, com teclado. Corrigir o que for pequeno.
- Riscos: sujar o banco de teste (apagar no fim); bug grande que não caiba (vira lote próprio).
- Testes: o próprio roteiro, com o resultado de cada fluxo em `passagem.md`.

**L5 — Migrar para produção.** Ver `passagem.md` › Próximas sessões › 3.

### Logo depois do lançamento

| Pendência | Por que pode esperar |
|---|---|
| Rotina do rascunho parado (aviso em 30 dias, exclusão em 90) | Regra decidida, ainda sem rotina; só pesa depois de 30 dias. |
| Polimento: comentários mais limpos, detalhes do Feed, abrir o perfil pela foto, Chart Run (Ideias para depois) | Melhor esperar o retorno dos convidados. |
| Pódio da semana e Bolão do #1 | Fazem o grupo voltar toda semana; o Bolão precisa de regras. |
| Medir o chart pessoal com histórico longo (99 semanas) | O teste tem 5 semanas; os convidados conectam desde 03/01/2025. |
| Fila com todo mundo entrando junto | 2 req/s para o sistema todo, de 1 a 3 min por pessoa: com 8 pessoas, a última espera uns 20 min. Avisar no convite. |
| Acompanhar uso (banco, funções, Last.fm) | Com 8 pessoas fica longe dos limites; olhar uma vez por semana. |
| Música do perfil por busca (pedido em 29/11/2026) | Hoje é uma do próprio chart. Ideia: buscar qualquer música no Last.fm (`track.search`) e escolher da lista; nunca texto livre. Precisa de migração. |

### Mais tarde

| Pendência | Por quê |
|---|---|
| Abrir ao público | Depois do teste, da revisão do advogado e de domínio, e-mail e confirmação. |
| Domínio, e-mail próprio (Resend), confirmação de e-mail, "Reenviar confirmação", canal de contato ou ticket | Sem e-mail no teste (decidido em 28/11/2026). |
| Limpeza de contas inativas | No teste, contas inativas ficam (decisão 5). Rever ao abrir ao público. |
| Compartilhar e exportar a imagem do chart | Adiado; importa quando o produto abrir. |
| Conquistas, Comparar com amigo, tema claro, login com Google | Adiados. |
| `[DECIDIR]` Editar chart e aliases manuais | Só se os convidados pedirem muito. |
| Fase 4 (PWA, resumo por e-mail, retrospectiva, ligas, charts especiais, recálculo auditável, grupos públicos) | Evolução do produto. |
| Ritmo da fila entre instâncias | Só com escala. |
| Monetização | Exige contrato comercial com o Last.fm e sair do plano Hobby da Vercel. |

### Custos e limites (a conferir no L3)

Valores de memória; os números conferidos entram aqui no L3. Com 6 a 8 pessoas, nada chega perto dos limites.

| Serviço | O que importa |
|---|---|
| Vercel Hobby | Só sem fins comerciais (é o caso). Cron uma vez por dia. Cotas mensais de funções. |
| Supabase Free | Teste e produção ocupam os 2 projetos gratuitos. Banco de ~500 MB (~1 MB por pessoa, medido). Projeto parado por uma semana é pausado (o cron diário deve evitar; conferir). Conferir se há backup. |
| Last.fm | Sem custo, sem fins comerciais, crédito no rodapé, limite não publicado (erro 29). |
| Deezer | Sem chave, sem fins comerciais, limite por IP, só o endereço da imagem. |
| Spotify oEmbed | Público, sem chave. |

### Decisões (respondidas pelo Gabriel em 28/11/2026)

1. **Lançar:** teste com 6 a 8 pessoas, por algumas semanas.
2. **Nome:** UNIVER25 no teste. Nome novo e domínio ficam para depois.
3. **Idade mínima:** 18 anos no teste (`regras-do-univer25.md` › Privacidade e exclusão). Implementar no L2.
4. **Jurídico:** Claude escreve os textos no L2; o Gabriel manda para o advogado.
5. **Contas inativas continuam** (não apagar, não pausar o grupo). A sincronização continua automática: quem não abre o site mas ouve música continua contando no chart, e é para isso que o grupo existe. Custo: 1 a 3 pedidos ao Last.fm por pessoa por semana e ~1 MB por pessoa no banco, desprezível com 8 pessoas. Conta com o Last.fm revogado ou privado já para de sincronizar sozinha (falha permanente). Sincronização "manual" quebraria o fechamento da semana, que precisa dos dados de todos.
6. **Redesign:** só um teste, não bloqueia.
7. **`/api/sync/acordar`:** é o endereço que o app chama quando alguém conecta o Last.fm ou clica em "Tentar novamente", para a fila começar na hora em vez de esperar a rotina do dia seguinte. Hoje qualquer pessoa logada pode chamá-lo sem parar, e cada chamada gasta uma função da Vercel. O limite proposto: uma vez por pessoa a cada 5 minutos, como o "Tentar novamente". Pequeno; fica no L1.
8. **Backup:** ver a decisão B abaixo.
9. **Sem contato e sem e-mail:** confirmação de e-mail desligada e "Esqueci a senha" resolvido pelo Gabriel (seção acima).
10. **Sem planos pagos.**
11. **Histórico oculto** (se a autorização não ler): avisar no cadastro para desligar "ocultar histórico" no Last.fm.

### Decididas depois (28/11/2026)

- **A. Endereço da produção:** projeto novo na Vercel, **novouniver25.vercel.app** (conferir se o nome está livre ao criar), com o Supabase **univer25-prod**. O `univer25-teste` continua sendo o ambiente de teste.
- **B. Backup:** uma cópia manual do banco de produção **antes de cada migração em produção**, guardada no computador do Gabriel, fora do Git. O L3 cria o comando (`npm run db:backup` ou parecido) e escreve aqui o passo a passo para o Gabriel rodar sozinho, inclusive como restaurar.
- **C. Contato nos Termos:** "Em breve" (teste entre amigos). Avisar o advogado; um canal de verdade entra antes de abrir ao público.

## Fase 4 — Evolução

- PWA antes de aplicativo nativo;
- resumo semanal por e-mail;
- retrospectiva do grupo;
- ligas e temporadas;
- charts especiais (Meio de Ano e Anual);
- recálculo de semanas fechadas, como nova versão auditável, se houver necessidade;
- grupos públicos e descoberta de grupos;
- integração futura com outras fontes, se houver caminho técnico e autorização;
- monetização somente depois de revisar custos, licenças e limites de Last.fm, imagens, Vercel e Supabase.

## Critério de pronto de cada fatia

Uma fatia só deve ser considerada pronta quando:

- possui estados de carregamento, vazio e erro;
- funciona no celular;
- pode ser usada pelo teclado nos elementos principais;
- tem contraste aceitável;
- possui testes de regra e acesso relevantes;
- está publicada no ambiente de teste;
- foi comparada ao Figma;
- possui documentação de passagem atualizada.
