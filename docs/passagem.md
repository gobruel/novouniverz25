# Passagem

Documento de passagem entre sessões: o que já existe, onde está e qual é o próximo passo.
Atualizado em 28/11/2026 (Fase 3 terminada no ambiente de teste: fatias 1 a 13; ver Ideias para depois em prioridades.md).

**Plano até o lançamento (28/11/2026):** `prioridades.md` › Até o lançamento e depois › **Checklist do lançamento do teste** (6 a 8 pessoas, nome UNIVER25, sem e-mail, sem planos pagos, idade 18). Lotes L1 segurança → L2 Termos/Privacidade/idade → L3 prontidão → L4 ensaio geral → L5 produção. Nada implementado. Produção: novouniver25.vercel.app + Supabase univer25-prod; backup manual antes de cada migração; contato "Em breve". **Próximo:** o Gabriel faz os passos dele do checklist; depois, L1.

**Sessão de 29/11/2026 (fechar o produto):** o `main` já tem os Testes 1 a 19. Decididas com o Gabriel todas as pendências do redesign, dos charts especiais e de Conquistas (ver `regras-do-univer25.md`, entradas de 29/11). Feito: **1. Match** com a fórmula nova (plays em comum ÷ total de plays), commit do Match; **2. Comparar** (janela com o Match das 5 últimas semanas e os itens em comum com cor por categoria; no grupo, 3 pares mais e 3 menos parecidos, com "Ver todos"), commit `9213ba0`, conferido em 1440px e 375px. **3. Charts especiais** com dados reais (commit `f50d4d6`): regra pura `domain/special-charts.ts` (7 testes), tela Especial com Mensal/Meio/Fim de ano, setas por mês ou ano, aviso "sai em dd/mm" antes do fim; "Desde sempre" saiu. Conferido em 1440/375 (build no modo simulado). **Falta do item 3:** o aviso no sino (migração no `univer25-test`, aguarda o ok do Gabriel). `npm test` = 361. **Próximo (um item por vez, regra antes de código):** 4. Almanaque com dados reais (5 recordes na lateral esquerda, um seletor, All Kill desativa o seletor; sai "Pessoas do grupo"); 5. Conquistas: tirar a prévia e mostrar "Em breve"; 6. Exportar: manter só "Copiar link" e o resto "Em breve" (confirmar com o Gabriel). Depois: rever as faixas das frases do Match, conferir em 1440/375 e seguir L1 a L5. O Gabriel pediu para gastar poucos tokens.

## Teste de UX no branch `redesign` (29/11/2026)

- **Tudo é teste:** o Gabriel decide no fim o que fica. O `main` não mudou. A primeira tentativa (redesign inteiro) foi desfeita em `5d6ea76`.
- **Teste 17 a 19 (29/11):** personalização do perfil no banco de teste (`20261129120000_personalizacao_perfil.sql`, **aplicada no `univer25-test`** com o ok do Gabriel; `supabase/tests/personalizacao.test.ts`, 4 testes): Configuração › Personalização (capa, cor de destaque, música do perfil, prévia), topo dos perfis com capa, anel e música acima das abas; perfil visitado com abas Agora/Conquistas e coluna direita (Últimas conquistas, grupos em comum como botões em 2 colunas, Match + Comparar); meu perfil com Últimas conquistas e Exportar no roxo; Conquistas com certificações (vinil com cor no centro) e Progresso, tudo com dados de exemplo. Conferido no navegador e a personalização da conta do Gabriel voltou ao padrão depois do teste. Teste 19: perfil visitado só com os #1, capa esmaecendo e Grupo › Almanaque (prévia).
- **No app (commits "Teste 1" a "Teste 16"):** texto mínimo de 12 px e menos espaço entre topo e abas; busca, filtro (só ícone), compartilhar e ajuda na linha de Artista/Música/Álbum; "Próxima atualização" no topo do grupo (`NextChartCountdown`, `currentWeekEnd`/`timeUntil`); comentários do item em uma linha, com data e ações no hover; Chart Run com legenda Esta semana (roxo) · Pico (contorno grosso) · Pico #1 (ouro) · Fora (cinza), outras semanas com contorno fino; Exportar e Compartilhar no grupo, só o visual (`ExportShare.tsx`; só "Copiar link" funciona); Conquistas › Progresso e desbloqueios como prévia (`data/achievements-preview.ts`); seletor de grupo numa linha, de largura fixa, com a lista num painel; foco dos campos de texto na própria borda; Semanal/Especial no lugar do "Atual", com "Ir para atual" e as edições Fim de ano, Meio do ano, Mensal (com seletor de mês) e Desde sempre, só o visual (`SpecialChart.tsx`, `data/special-charts.ts`). Voltaram ao original: seletor verde e etiquetas de movimento.
- **Só visual (`revisao-visual/redesign/`, fora do git; servidor "proposta", porta 4321):** `proposta.html` (1), `proposta-2.html`, `proposta-3-cards.html`, `proposta-4-resumao.html`, `proposta-5-pendencias.html` (modo claro na seção 5), `visual-exportar-conquistas-personalizacao.html`, `visual-2-…`, `visual-3-decisoes.html` (capas), `visual-4-final.html` (disco), `visual-5.html` (perfis, miniaturas, vinil, Almanaque e o relatório do que falta).
- **[FAZER]** (já desenhado): Almanaque com dados reais (o visual já está no app); gerar a imagem de exportação; cálculo dos charts especiais; trocar as prévias de Conquistas pelos dados reais; conferir em 375 px o que só foi visto no desktop; Ideias para depois já anotadas em `prioridades.md`.
- **[DECIDIR]:** a lista completa está em `regras-do-univer25.md` › "Redesign: personalização, perfis, exportar e Almanaque", › Charts especiais e › Conquistas. **Próxima sessão:** passar por essas pendências com o Gabriel.
- **Testes:** `npm test` = 352; `tsc`, lint e build ok. Se o grupo ficar preso em "Abrindo o grupo…" no dev depois de um `npm run build`, parar o dev, apagar `.next/dev` e subir de novo.

## Fase 3 › lote D — tutoriais, novo código e exportação (fatias 11 e 13) + mais gêneros (28/11/2026)

- **Decisões do Gabriel (28/11):** código: só "gerar novo código" (fechar entradas já é o "cancelar"); exportação em **um arquivo JSON**; gêneros: a lista pode ser maior (16), a coluna mostra os 5 maiores (eu tinha entendido "no máximo 5 gêneros"). Anotados para o futuro em `prioridades.md` › Ideias para depois: revisar o Chart Run e conferir se toda foto de perfil abre o perfil.
- **Banco** (as duas **aplicadas no `univer25-test`**): `20261128170000_mais_generos.sql` (16 gêneros; `items.lastfm_tags` com as 10 tags mais fortes, para mudar a lista sem a API; `set_artist_genre(item, gênero, tags)`; todos os artistas voltaram para a fila e "brasileira" virou sem gênero até a nova busca) e `20261128180000_convite_exportacao.sql` (`regenerate_invite_code`, só o admin; `export_my_data`, só os dados da pessoa e o @ dos outros).
- **⚠️ Gêneros incompletos no teste:** o Gabriel pediu para **não rodar a rotina agora**; os artistas vão sendo refeitos pela rotina diária (60 por rodada). Para completar de uma vez: `npm run sync:rotina` (~1000 pedidos ao Last.fm, ~9 min).
- **App:** `data/support.ts` (6 tutoriais) e a aba Tutoriais no `SupportScreen`; "Gerar novo código" (com confirmação) no card Convidar da aba Membros, só para o admin e com as entradas abertas; `services/data-export.ts` + `profile/DataExportCard.tsx` (Configuração › Seus dados; o e-mail vem da sessão); `GENRES_SHOWN = 5`.
- **Testes:** `supabase/tests/convite-exportacao.test.ts` (5), `generos.test.ts` (reescrito, 5), `data/__tests__/support.test.ts` (2), `services/__tests__/data-export.test.ts` (1). `npm test` = 343.
- **Conferido:** `tsc`, lint, `npm test`, build; no navegador (build de produção, `sunpyre@`): Tutoriais (6, abrir um guia); "Baixar meus dados" (interceptei o download na página para não gravar arquivo: `univer25-dados-sunpyre-2026-11-28.json`, 63 KB, 375 posições, 2 posts, e-mail; "Arquivo baixado."); "Gerar novo código" abre a confirmação (**cancelei: o código do grupo de teste não mudou**; abri e fechei as entradas de novo); Mix com "1 item ainda sem gênero". **Não conferido no navegador:** gerar o código de fato (coberto pelos testes do banco).

## Fase 3 › lote C — estatísticas do grupo (fatias 8, 9 e 10, 28/11/2026)

- **Decisões do Gabriel (28/11):** gêneros no máximo 5 (Pop, Rock, Hip-hop, Eletrônica, Brasileira); Ouvinte do momento com artista, plays dele e "% da semana" (sugestão aceita no lugar da hora estimada); frase do Dashboard comparando com a semana anterior. Registradas em `regras-do-univer25.md`. Ideias do Feed e comentários mais limpos anotadas em `prioridades.md` › Ideias para depois.
- **Banco:** migração `20261128160000_generos.sql`, **aplicada no `univer25-test`**: `items.genre` (só os 5 ids) e `items.genre_checked_at`; `set_artist_genre` (só o servidor; passa para as músicas e álbuns do artista); gatilho `items_inherit_genre` (música e álbum novos herdam).
- **Servidor:** `server/lastfm/artist-genres.ts` (`artist.getTopTags` + `fillArtistGenres`: nunca procurados primeiro, renova a cada 90 dias; erro temporário fica para a próxima). Passo novo da rotina (`fillGenres`, 60 por rodada na rota, sem limite no script); `SupabaseSyncStore` ganhou `artistsWithoutGenre` e `saveGenre`. Rodei `npm run sync:rotina` no teste: 962 de 1000 artistas ganharam gênero (1000 pedidos, ~8,5 min).
- **App:** regras puras em `domain/group-stats.ts` (top 3, Ouvinte do momento, Match do grupo, gênero pela tag, Mix e frase); `data/genres.ts`; `data/group-stats.ts` (`useWeekRankings` carrega sob demanda as posições dos membros na semana mostrada, via `ensureWeekRankings` em `remote-store.ts`, limpo a cada leitura completa); itens com `genre`. Componentes: `group/GroupStatsSidebar.tsx` (Mix, Match com "Ver comparação completa", Maiores ouvintes; Exportar segue "Em breve") e `dashboard/ListenerOfMoment.tsx`; frase nova no `WeekSummary`. Saiu `GROUP_SIDEBAR`.
- **Testes:** `supabase/tests/generos.test.ts` (4), `domain/__tests__/group-stats.test.ts` (8), `server/lastfm/__tests__/artist-genres.test.ts` (3). `npm test` = 334.
- **Conferido:** `tsc`, lint, `npm test`, build; no navegador (build de produção, `sunpyre@`, 1440px e 375px): coluna do grupo na semana #5 (Pop 9, Brasileira 1; Match 5% com os 6 pares; gabriex 335, Ziggy 307, Pocpisadeira 214) e na semana #1 (carregada sob demanda: números diferentes); Dashboard com "Vocês ouviram +10% mais Pop…" e Ouvinte do momento (IZA, 85 plays, 25% da semana); celular sem estouro.

## Fase 3 › lote B › ajustes do Feed pedidos pelo Gabriel (28/11/2026)

- **Escala:** no produto, o tamanho do Figma ficou grande para uma lista. Post com avatar de 44 px ao lado, nome em `label1` com @ e hora na mesma linha, texto em 15 px, posts separados por linha (antes 64 px, `h4`, `body1` e 56 px de espaço). Compositor e atividade na mesma escala.
- **Emojis "agrupados" (bug):** o painel do "+" se ancorava no botão de 36 px e, com `w-auto`, espremia a grade. Agora `w-max` (8 numa linha no desktop, 4×2 no celular); pílulas menores. O `cn` não junta classes conflitantes (é só `clsx`): para trocar o padding do `Popover` usar `p-2!`.
- **Card do item:** mostra a posição (#N) com a etiqueta de movimento, plays e pontos (no celular, só plays) e um rodapé com categoria, semana e datas; o card inteiro leva ao chart. Os números vêm do chart já carregado (`attachedItemView` em `data/feed.ts`), sem mudar o banco. Outras estatísticas: acrescentar em `ATTACHMENT_STATS` (`data/feed-texts.ts`).
- **Spotify:** `ui/SpotifyIcon.tsx` (o ícone oficial, em #1ED760) no card, que também diz o tipo (Música, Álbum, Artista, Playlist).
- **Conferido** no navegador (build de produção, 1024px e 375px), com os posts do Gabriel no grupo Teste Last.fm; o meu post de teste foi apagado. `tsc`, lint e os testes de `src` (o banco não mudou).

## Fase 3 › lote B — reações, comentários, posts e atividade (fatias 5, 6 e 7, 28/11/2026)

- **Banco:** migração `20261128150000_feed.sql`, **aplicada no `univer25-test`**. Tabelas `item_comments`, `item_reactions`, `group_posts`, `post_reactions` e `group_events`, sem leitura direta pelo navegador; tudo por funções que exigem membro ativo (`private.require_member`). Leitura: `item_interaction`, `week_interaction_counts` (o balão de cada linha numa chamada só), `group_feed` (20 por vez, `p_before`), `group_activity` (30). Escrita: `add/edit/delete_item_comment`, `toggle_item_reaction`, `create/edit/delete_post`, `toggle_post_reaction`, `report_content`; `set_post_spotify_meta` só para o servidor (capa só dos CDNs do Spotify). Eventos: gatilho em `group_members` (entrou/saiu/removido) e `notify_chart_closed` (chart fechado); comentário grava o próprio evento. Notificação nova `mention` (com `post_id`/`comment_id`, apagada junto). Emojis em `private.reaction_emojis()`. `app_limits`: `commentMax`, `postMax`, `activityShown` (`FEED_LIMITS`).
- **Servidor:** `/api/feed/spotify` (só o autor, uma vez por post; oEmbed com 4 s de prazo; se falhar, o post fica com "Ouvir no Spotify").
- **App:** `domain/feed-rules.ts` (texto, link do Spotify, @menções, quem edita/apaga, reação na hora); `data/reactions.ts` (os 8 emojis), `data/feed.ts` (leituras com cache por chave, fora do `AppDb`), `data/feed-texts.ts`; `services/feed.ts`. Componentes: `FeedTab` (posts + coluna de atividade; no celular a atividade vem depois), `PostComposer` (anexo: item de uma semana pelo seletor, ou link do Spotify), `PostCard` (menu Editar/Apagar/Denunciar, card "Semana #N" com "Ver chart completo"), `ReactionBar` (pílulas + "+" com os 8), `MentionText`, `ItemInteraction` (agora de verdade) e o balão do chart com contagem. `ReportDialog` (em `PersonMenu`) virou genérico. Saíram `data/interactions.ts` e os tipos antigos da interação; o "Em breve" do Feed.
- **Testes:** `supabase/tests/feed.test.ts` (21) e `domain/__tests__/feed-rules.test.ts` (6). `npm test` = 319 (~68 s; o `hookTimeout` do Vitest subiu para 60 s porque a primeira aplicação das 16 migrações, com 9 arquivos em paralelo, passava dos 10 s padrão).
- **Conferido:** `tsc`, lint, `npm test`, build; no navegador (build de produção, `sunpyre@`, 1440px e 375px): Feed vazio (estados vazios do Feed e da atividade), link inválido recusado, post com link do Spotify (o oEmbed trouxe título e capa), reação pelo "+" e tirar clicando na pílula, comentário num item do chart (balão com contagem e badge, painel sem estouro no celular), o comentário na atividade, apagar o post pela confirmação e o comentário. **Apaguei tudo o que criei**: o banco de teste ficou como estava. **Não conferido no navegador:** @menção chegando no sino, editar, denúncia enviada, item do chart anexado e "Carregar mais" (cobertos pelos testes do banco; precisam de mais contas ou de mais de 20 posts).
- **Atenção:** a primeira carga logo depois de subir o `prod-3000` ficou presa em "Abrindo o grupo…" sem nenhum pedido ao Supabase; recarregar resolveu e não se repetiu (inclusive com F5 no Feed). Se voltar a acontecer, investigar a sessão do Supabase na carga.

## Fase 3 › lote A — convite pela plataforma e privacidade (fatias 3 e 4, 28/11/2026)

- **Migração aplicada no `univer25-test`** (28/11/2026, com o ok do Gabriel).
- **Banco:** migração `20261128140000_convite_privacidade.sql`: tabelas `group_invitations` (só por funções; uma por pessoa e grupo; 7 dias) e `privacy_settings` (sem linha = padrão; lida pelo dono e por quem vê o perfil completo). Funções `invite_to_group(grupo, @)`, `accept_group_invitation`, `decline_group_invitation`, `update_privacy`; `private.add_member` (entrada comum a código e convite; entrar apaga os convites do grupo) e `private.privacy_of`. Alteradas: `join_group` (usa `add_member`), `list_notifications` (campo `invitation` com `block`: expirado, limite, lotado, entradas fechadas, já membro), `send_friend_request` (erro `privacy`), `get_profile_preview` (traz `friendRequests`, `groupInvites` e `top`), `block_user` e `remove_account` (apagam convites; a conta apagada leva também notificações e privacidade), `purge_old_notifications` (convites de mais de 90 dias), `app_limits` (`groupInvitationDays`, `GROUP_INVITATIONS` em `constants.ts`). Notificação nova `group-invite`, apagada junto com o convite.
- **App:** `domain/privacy-rules.ts` (padrão, `canSendFriendRequest`, `canInviteToGroup`, `showInSuggestions`); textos em `data/privacy-texts.ts`; `services/invitations.ts` e `services/privacy.ts`. Aba Membros: "Convidar pelo @" no card Convidar (só com entradas abertas e grupo não lotado). Perfil visitado: `InviteToGroup` passa a mandar o convite (antes copiava o link) e respeita "só amigos". Sino: Aceitar (entra e abre o grupo) e Recusar no próprio aviso, ou o motivo de não dar. Configuração › Privacidade com os 4 controles (grava a cada mudança e volta se falhar). Prévia (visitante e quem é de fora, sem bloqueio): `PreviewTopRow` com o #1 de cada categoria. `FriendButton` mostra "só aceita pedidos de quem divide um grupo" no lugar do botão. Sugestões escondem quem desligou. `lookupHandle` passou a buscar a prévia uma vez por @ também para quem já está no banco (só ela traz o Top 1).
- **Testes:** `supabase/tests/convite-privacidade.test.ts` (16) e `domain/__tests__/privacy-rules.test.ts` (6); em `permissoes.test.ts`, as chaves da prévia foram atualizadas. `npm test` = 292.
- **Conferido:** `tsc`, lint, `npm test` (292), build; no navegador (build de produção, `prod-3000`, `sunpyre@`, 1440px e 375px): Configuração › Privacidade (padrões certos, "Salvo.", sem estouro no celular); prévia pública pelo `get_profile_preview` sem login (com o Top 1 da semana 20/11 ligado, `null` desligado); aba Membros com entradas fechadas (aviso no lugar do campo) e abertas ("Convidar pelo @": campo vazio, @ inexistente e "já está no grupo"). Depois voltei o Top 1 para desligado e fechei as entradas do grupo, como estavam. **Não conferido no navegador:** convite enviado de verdade, Aceitar/Recusar no sino e o `PreviewTopRow` desenhado (precisam de uma segunda conta de fora do grupo ou de sair da sessão; cobertos pelos testes do banco).
- **Decisões de implementação (registradas em regras › Privacidade do perfil):** Top 1 = só a última semana fechada (sem voltar a semanas antigas); bloqueio no convite responde "@ não encontrado"; o convite continua valendo se quem convidou sair do grupo; sem limite diário de convites (um por pessoa e grupo de cada vez).

## Fase 3 › agilizar + fatia 12 (28/11/2026)

- **Testes do banco mais rápidos:** `supabase/tests/banco.ts` aplica as migrações uma vez por arquivo e cada teste recebe um `clone()` do PGlite. `npm test` de ~60 s para ~21 s (270 testes).
- **Leitura dobrada na carga:** o Supabase avisa `SIGNED_IN` também ao restaurar a sessão (carga da página, foco na aba), e cada aviso relia tudo. `remote-store.ts` guarda quem estava logado (`knownUser`) e só relê se a pessoa mudar. Perfil visitado (build de produção): de ~2,5 s e 49 pedidos para ~1,6 s e 25.
- **Histórico pessoal por partes (fatia 12):** as posições são pedidas em blocos de 12 semanas (até 900 linhas, uma página), vários ao mesmo tempo (`loadEntries`, `WEEKS_PER_REQUEST`), em vez de páginas de 1000 linhas uma depois da outra. Com 99 semanas: 9 pedidos em 2 rodadas no lugar de 8 em fila. Conferido: chart pessoal igual (Semana #5, 335 plays). **Não medido com 99 semanas** (o projeto de teste tem 5).
- **Lotes:** as fatias que faltam viraram 4 lotes (A a D) em `prioridades.md` › Plano da Fase 3.
- **Dica:** o dev leva ~10 s por página (compilação); para medir carga, usar `npm run build` e `prod-3000` (a sessão de teste fica no endereço da porta 3000).

## Fase 3 › fatia 2 — notificações (28/11/2026)

- **Banco:** migração `20261128130000_notificacoes.sql` (aplicada no `univer25-test`): tabela `notifications` (só o dono lê; ninguém grava pelo navegador), `list_notifications` (30 mais recentes, com nome de quem agiu e do grupo; esconde bloqueados), `mark_notifications_read`, `purge_old_notifications` (90 dias, só o servidor). Gatilhos dentro de `send_friend_request`, `accept_friend_request`, `remove_friend_request`, `block_user` e `save_group_week_chart` (`private.notify_chart_closed`). `app_limits` ganhou `notificationsShown`, `notificationRetentionDays`, `chartClosedNotifyDays` (`NOTIFICATIONS` em `constants.ts`).
- **Rotina:** passo 6 apaga as notificações antigas (`RoutineStore.purgeNotifications`).
- **App:** `domain/notification-rules.ts` (link de cada aviso, não lidas, "há 5 min"); `data/notifications.ts` (lista própria, fora do `AppDb`; lê ao abrir e a cada 60 s com a aba visível; textos); `services/notifications.ts`; `layout/NotificationsBell.tsx` no `Header` (só com sessão): ponto vermelho, painel com carregando, vazio e erro; abrir marca como lidas e mantém o destaque até fechar; no celular ocupa a largura do cabeçalho.
- **Testes:** `supabase/tests/notificacoes.test.ts` (12) e `notification-rules.test.ts` (3). `npm test` = 270.
- **Conferido:** `tsc`, lint, `npm test`, build; no navegador (dev, `sunpyre@`, 1440px e 375px): sino com "1 nova", painel, marcar como lida, Esc devolve o foco, sem estouro no celular. Para ver um aviso real, gravei no projeto de teste o "chart fechado" da semana 20/11 do grupo Teste Last.fm para os 4 membros (script fora do Git). **Não conferido no navegador:** avisos de amizade (precisam de duas contas; cobertos pelos testes do banco).
- **Atenção:** não rodar `npm run build` com o `npm run dev` ligado: os dois usam a `.next` e o dev passa a servir HTML velho (deu erro de hidratação no cabeçalho até apagar a `.next`).

## Fase 3 › fatia 1 — desfazer amizade, bloquear e denunciar (28/11/2026)

- **Banco:** migração `20261128120000_bloquear_denunciar.sql` (aplicada no `univer25-test`): tabelas `user_blocks` (só quem bloqueou lê) e `reports` (ninguém lê pelo navegador); funções `unfriend`, `block_user` (desfaz amizade e pedidos), `unblock_user`, `my_blocks` (quem eu bloqueei, com nome; quem me bloqueou, só o id), `report_user` (motivo da lista, até 500 caracteres, 10 por dia). `send_friend_request` recusa com bloqueio em qualquer direção. `remove_account` apaga bloqueios e denúncias feitas. `app_limits` ganhou `reportsPerDay` e `reportDetailsMax`.
- **App:** `AppDb.blocks` (lido por `my_blocks` em `remote-store.ts`); `getBlockState`/`listBlockedUsers` no repository; `blockStatus` e `canViewProfile(..., blocks)` em `domain/social-rules.ts`; sugestões sem bloqueados. `profile/PersonMenu.tsx` (menu + confirmações + janela de denúncia), `FriendButton` (Amigos vira menu; `block`; `menu` mostra "Mais opções"), perfil visitado ("Você bloqueou X" + Desbloquear), aba Amigos (menu nos amigos), `profile/BlockedUsersCard.tsx` na Configuração. Motivos em `data/report-reasons.ts`; limites em `REPORT_LIMITS`.
- **Testes:** `supabase/tests/bloqueio-denuncia.test.ts` (14) e 2 de regra. `npm test` = 255.
- **Conferido:** `tsc`, lint, `npm test`, build; no navegador (dev, `sunpyre@`): menu "Mais opções", bloquear → "Você bloqueou", Configuração › Bloqueados no celular (375px, sem estouro) → desbloquear → "Você não bloqueou ninguém"; validação da denúncia ("Escolha um motivo"). **Não conferido no navegador:** o menu "Amigos" (precisa de duas contas amigas) e o envio da denúncia (não enviei para não sujar o banco; coberto pelos testes do banco).
- **Pendências:** (limites de denúncia confirmados pelo Gabriel em 28/11.) O perfil visitado leva ~10 s para abrir no servidor de desenvolvimento (fatia 12, histórico por partes).

## Revisão geral antes da Fase 3 › Parte 2 — código (28/11/2026)

Pedido do Gabriel: apagar tudo o que for inútil pensando na publicação oficial, e melhorar a manutenção.

- **Modo simulado e dados fictícios removidos.** O app só roda com o Supabase (as chaves do `.env`; na Vercel, as variáveis do projeto). Saíram `data/fixtures/`, `data/simulation.ts`, `data/fixture-scrobble-source.ts`, `SimulationBar`, `SimulationNote`, a latência simulada, "Ver como", "Simular erro no chart", `npm run db:semear` e o teste dos dados fictícios. Os serviços (`auth`, `groups`, `profile`, `social`, `session`, `charts`) têm só a versão real; `supabase-groups.ts` virou `groups.ts`. O chart deixou de esperar a latência falsa de ~0,5 s.
- **Banco em memória:** `mock-store.ts` → `store.ts` (`AppDb`, sem localStorage); `use-mock-db.ts` → `use-store.ts` (`useStoreReady`). `SyncFailure` mora em `store.ts`.
- **Landing:** a demonstração tem dados próprios em `data/landing.ts`. **Balão de interação:** abre vazio até a Fase 3 (`data/interactions.ts`).
- **Banco de teste limpo:** apagados os 5 grupos da semente (Univerzais, Douze Points, Lados B, Coral da Firma, Clube da Madrugada), 35 perfis e 29 logins de teste (semente, coral, `perfil.etapa`, `perfil.teste`, perfis já removidos) e 13 itens sem uso. Ficaram as 4 contas ligadas ao Last.fm e o grupo Teste Last.fm. O `lastfm:ligar-teste` lê a senha de `TEST_ACCOUNT_PASSWORD` (`.env`).
- **`lastfm-teste/`:** os scripts da exploração da Parte C saíram; o relatório foi para `docs/relatorio-teste-lastfm.md`. A pasta guarda só `grupo.local.json` (fora do Git) para os scripts de teste.
- **Repetições:** `ui/SettingsCard.tsx` (`SettingsSection`, `SettingsField`) nas duas Configurações; `profile/ProfileIdentity.tsx` (avatar, membro desde, nome, @) no perfil próprio e visitado; `data/categories.ts` (categorias e rótulos, antes em 6 lugares); `data/coming-soon.ts` (blocos "Em breve").
- **Código morto:** `findGroupByInviteCode`, `listUserRankings`, `joinBlock`, `slugify`, `weekIdFromStart`, `hasReachedGroupLimit`, `hasActiveFilters`, `isLookupPending`, `lastRemoteError`, `dateOfWeekId` (as regras de entrada e limite ficam no banco). Props sem uso em `FriendButton`/`FriendsTab`.
- **Servidor:** `/api/conta/excluir` usa `supabaseAdmin()` e `userIdFromRequest()` como as outras rotas. `/design-system` só abre em desenvolvimento. Segurança conferida: RLS nas 22 tabelas, `search_path` fixo nas funções com permissão de dono, chave de serviço só no servidor, identidade sempre pelo token.
- **Hover do avatar:** sem a dica nativa do navegador (o "nome embaixo" que parecia o hover fora do lugar; agora só nas pilhas de avatares) e anel verde no próprio círculo (`AVATAR_HOVER`, com `group` no link).
- **Testes novos:** `domain/__tests__/profile-social-calendar.test.ts` (nome/@, exclusão de conta, amizade, quem vê o perfil, Match e frases, calendário). `npm test` = 239.

**Conferido:** `tsc`, lint, `npm test` = 239, build; no navegador (servidor local, `sunpyre@`): Dashboard, Grupo › Membros (hover), Perfil › Amigos e Configuração, perfil visitado. **Fica para depois:** `import "server-only"` nos módulos de `src/server` (os scripts `tsx` também os importam; precisa separar antes); limitar `/api/sync/acordar` por pessoa se houver abuso (hoje qualquer pessoa logada acorda a rotina, que é idempotente).

## Revisão geral antes da Fase 3 › Parte 1 — visual (28/11/2026)

Revisadas no ambiente de teste (conta `sunpyre@univer25.test`, grupo `/grupo/teste-lastfm`; antes, `gabriel@`) Landing, cadastro, login, Dashboard, Grupo, Perfil, Perfil visitado e Suporte, em 1440px e 375px. Prints da revisão em `revisao-visual/` (fora do Git). Aprovado e corrigido:

- **Fontes:** Open Sans só nos títulos de destaque; o resto em Geist 800/900 (ver Convenções). `text-h2`…`text-h4` deixaram de ser Open Sans; 21 componentes perderam o `font-display`. Open Sans carrega só 700 e 800. Login e cadastro com título em Extrabold (era Semibold, fora do style guide).
- **Hover do avatar:** com foto, a imagem inline criava uma folga e o anel descia 7px abaixo do avatar. `Avatar` (img em bloco) e `UserMenu` (botão `flex`).
- **Subtítulo do grupo** (Grupo e Dashboard): 16/18px em `text-fg-muted` (era 22px quase branco).
- **Abas:** brilho roxo saindo do sublinhado na aba ativa; sem barra de rolagem no celular.
- **NEW:** estrela cheia no lugar do Sparkles; etiquetas de movimento com texto escuro em todas as cores (Caiu/RE passam de 3,9:1 para 5,4:1) e 10px.
- **Resumo semanal do perfil:** escondido, vira "Mostrar resumo" ao lado de "Semana #N"; a escolha fica no navegador (`lib/use-stored-toggle.ts`, chave `univer25.perfil.resumo-semanal`).
- **Botões desabilitados:** contorno apagado (antes, cinza-claro chamando mais atenção que o principal); carregando mantém a cor da variante.
- **Celular:** sino desabilitado escondido para o seletor de grupo caber; avatar do perfil (próprio e visitado) ao lado do nome.
- **Landing com sessão aberta:** usa `AccountHeader` (menu da conta no lugar de "Login").
- **Reticências** no título dos cards Top 1 (Dashboard e perfil), em vez de quebrar no meio da palavra.
- **Foco dos campos** (e-mail, senha, busca): na borda do campo, não no input de dentro. O `:focus-visible` global foi para `@layer base`.
- **Coluna "Em breve":** cards compactos com texto, sem barras de esqueleto. **Suporte:** controle FAQ/Tutoriais/Ticket no tamanho normal.
- O Dashboard "sem dados" da conta `gabriel@` era só a semente (semana 20/11 congelada vazia); com a `sunpyre` mostra os dados.

**Conferido:** `tsc`, lint, `npm test` = 238, build; no navegador (servidor local, Supabase de teste, `sunpyre@`): Grupo, Perfil (resumo escondido e lembrado após recarregar), Dashboard, Landing com sessão e Suporte em 1440px e 375px, sem estouro horizontal; avatar e botão com a mesma altura (56px); fontes conferidas pelo estilo calculado. **Não conferido:** telas de criação de grupo, Configuração e modais depois da troca de fonte (mesmos utilitários, sem estouro esperado).


## Fase 2 › etapa 3 — fechar a Fase 2 (em andamento)

**Sessão dos `[DECIDIR]` (27/11), decidido e implementado:** nome exibido = grafia mais recente (`item-catalog.ts` › `renamedItems`, gravado em `items.name`); música e álbum **sem MBID** usam o artista principal (`lastfm-week.ts`); foto de artista renovada a cada 90 dias (`ARTIST_PHOTO_RENEW_DAYS`, rotina diária; renovação sem resultado mantém a foto); "Tentar novamente" em 5 min (constante + migração `20261127190000_decisoes_27_11.sql`, aplicada no teste) e texto "Não precisa fazer nada". `npm test` = 238. **Efeito nos dados de teste:** músicas e álbuns com feat. sem MBID já gravados ficam com o artista combinado; as semanas novas criam o item com o principal (pode dividir o histórico desses poucos itens no projeto de teste; em produção começa limpo). **Seguem em aberto:** Editar chart (sugerido para a Fase 3) e histórico oculto (depende do teste).

**Próximo:** e-mail próprio (Resend + domínio) para ligar a confirmação de e-mail; depois, produção.

**Itens 2 e 3 (cadastro e telas novas), 27/11:**
- Cadastro: etapa na URL (`?etapa=lastfm|perfil`, só no modo Supabase), então voltar do Last.fm pelo navegador não cai mais no formulário. Texto do "não autorizou" diz que dá para seguir sem o Last.fm. Link de confirmação inválido tem texto próprio (vai ao login, não à recuperação de senha). `ProfileStep`: aviso quando o Last.fm está conectado mas a sugestão não veio; não fica girando se a busca der erro.
- Decidido: cadastro interrompido leva a "Terminar meu perfil" no login (regras › Amizade e perfil). Migração `20261127180000_perfil_confirmado.sql` (`profile_details.profile_confirmed_at`, marcada pelo `update_profile`; `profile_confirmed()`), aplicada no `univer25-test`; teste em `supabase/tests/perfil-confirmado.test.ts`. `npm test` = 237. Confirmação de e-mail fica desligada (2 e-mails/h no Supabase; prioridades › Decisões da Fase 2).
- Microinterações (leves, desligadas com movimento reduzido): botões encolhem um pouco ao clicar; avisos (`Alert`) e etapas do cadastro entram com fade curto (`animate-enter`, no `@theme` de `globals.css`).
- Figma: não há captura de "Seu perfil", etapa do Last.fm, sincronização nem "Semana em fechamento"; seguem o style guide.
- Conferido: `tsc`, lint, `npm test` = 235, build; no navegador, o link inválido do cadastro no celular. **Não conferido:** a volta real do Last.fm sem autorizar (precisa de conta real); o "expirado" ainda volta para o Dashboard (cai no Dashboard com o aviso; no próximo login, o perfil é cobrado).



**Decisões tomadas** (registradas em `regras-do-univer25.md`): histórico desde 03/01/2025 na primeira conexão (no teste, uma data mais recente por constante do ambiente); coleta pelo histórico de scrobbles; ritmo da fila 2 req/s com espera 1, 2, 4, 8… min no erro 29; artistas combinados cortados em feat/ft/featuring/part./participação (e parênteses com eles ou com remix) só no ranking de artistas; capas pela API. **`[DECIDIR]` novos:** artista de álbuns e músicas sem MBID com artista combinado; renovação das imagens. **Foto de artista** decidida depois: API pública do Deezer (ver regras › Imagens; implementar na parte 4, junto da gravação dos itens).

**Propostos, ainda sem aprovação explícita:** intervalo mínimo do "Tentar novamente" de 15 min; novas tentativas automáticas em 5 min, 15 min, 1h, 3h e depois a cada 6h até as 48h.

**Plano (7 partes):** 1. artista principal (o empate do ranking individual ficou como estava); 2. cliente Last.fm no servidor e `LastfmScrobbleSource`; 3. autorização (conectar/retorno/desconectar); 4. fila e gravação dos rankings e da identidade dos itens; 5. rotina semanal, fechamento e charts congelados no servidor; 6. telas de sincronização; 7. teste com 4 perfis reais (5 semanas, só no projeto de teste) e autorização real com a conta do Gabriel.

**Parte 1 pronta:**
- **Empate do ranking individual:** a proposta de posição dividida e pontos pela média foi implementada e **desfeita** a pedido do Gabriel (27/11). Vale o desempate do grupo: plays e depois alfabético (nome, artista, ID); cada item tem a sua posição e os pontos dela. `weekly-ranking.ts`, `chart-engine.ts` e a fixture estão como no fim da Parte B, com um teste a mais (plays iguais não dividem posição nem pontos).
- `domain/item-identity.ts`: `mainArtistName` (marcadores em `ARTIST_FEATURE_MARKERS` / `ARTIST_BRACKET_MARKERS` de `constants.ts`). Ainda não é chamado: entra na fonte Last.fm (parte 2).
- Testes: `npm test` = 134.

**Parte 2 pronta (cliente e fonte Last.fm, sem banco e sem telas):**

| Arquivo | O que faz |
|---|---|
| `server/lastfm/client.ts` | `LastfmClient`: chamada GET, assinatura (`api_sig`), URL de autorização, ritmo de 2 req/s por processo, pausa de 1/2/4/8 min no erro 29 (e em HTTP 429), erros temporários × permanentes (4, 6, 9, 14, 15, 17 permanentes; 10 e 26, chave nossa, temporários). `lastfmClient()` lê `LASTFM_API_KEY`/`LASTFM_SHARED_SECRET` |
| `server/lastfm/recent-tracks.ts` | Todas as páginas do `user.getRecentTracks` na janela (200 por página, formato normal). Com `sk`, a chamada vai assinada |
| `server/lastfm/source.ts` | `LastfmScrobbleSource` (implementa `ScrobbleSource`): uma busca por pessoa e semana monta as 3 categorias; mensagens para a pessoa por código (privado, autorização, perfil inexistente, pausa); falha não fica em cache |
| `domain/lastfm-week.ts` | Janela da semana (`weekWindow`), contagem dos scrobbles (`countWeekScrobbles`: ignora "tocando agora" e fora da janela; artista principal no ranking de artistas, sem o MBID do combinado), `bestImage` (estrela cinza = ausente) |
| `domain/item-catalog.ts` | `MemoryItemCatalog`: reconhece/cria itens e aprende grafias e MBIDs em **lote**; no `commit` só fica o que entrou num top 25 (o resto é esquecido). `takeChanges()` devolve o que gravar (itens, aliases, MBIDs, imagens) — a parte 4 grava no banco |
| `domain/scrobble-source.ts` | Interface ganhou `fetchWeek` (3 categorias de uma vez), `code` e `retryAfter` na falha. A fonte fictícia também implementa |
| `domain/week-calendar.ts` | `weekFromFriday` (usado também por `remote-store.ts`) |

**Conferência real** (`npm run lastfm:conferir`, perfis em `lastfm-teste/grupo.local.json`, fora do Git; resultado em `lastfm-teste/saida/fonte-real.json`): 4 perfis × 5 semanas (23/10 a 20/11) em **56 requisições e ~47 s**; 905 itens guardados (antes do lote, eram 9.058, um por coisa ouvida); imagem em 99% das músicas e álbuns, 0% dos artistas. Chart de grupo Top 10 montado pelo motor com dados reais nas 3 categorias.

**Testes:** `npm test` = 160 (26 novos em `src/server/lastfm/__tests__/`, com um Last.fm falso, sem internet).

**Parte 3 pronta (autorização):**
- Migração `20261127130000_lastfm_conexao.sql`: `connect_lastfm(user, username, sessão)` (só o servidor; um perfil do Last.fm por conta, sem diferenciar maiúsculas; primeira conexão ou troca de perfil põe `backfill` na fila e `sync_state` em `queued`; reconectar o mesmo perfil só troca a sessão e tira o erro) e `disconnect_lastfm()` (a própria pessoa; rankings guardados ficam). Aplicada no `univer25-test` em 27/11.
- Rotas: `POST /api/lastfm/conectar` (token da sessão no cabeçalho; guarda quem pediu num cookie assinado HMAC de 10 min, só em `/api/lastfm`; devolve a URL de autorização) e `GET /api/lastfm/callback` (`LASTFM_CALLBACK_URL`; confere o cookie, `auth.getSession` assinado, `connect_lastfm`, volta para a tela de origem com `?lastfm=conectado|em-uso|negado|expirado|erro`). `server/lastfm/auth-state.ts`, `session.ts`, `server/supabase-admin.ts`.
- Telas: cadastro (etapa Last.fm), Dashboard e Configuração do perfil conectam de verdade no modo Supabase (sumiu o "em breve"); aviso da volta em `ui/LastfmReturnNotice.tsx` (textos em `data/lastfm-messages.ts`); desconectar chama `disconnect_lastfm`.
- `.claude/launch.json` ganhou `prod-3000` (o retorno do Last.fm vai para a porta 3000).
- Conferido no navegador (build de produção, conta de teste Lia): o botão leva à página de login/autorização do Last.fm; volta sem token mostra "não foi concluída"; volta sem o cookie (link forjado) mostra "expirou" e não liga nada. **Falta:** a autorização de verdade (precisa da sua conta do Last.fm e da migração aplicada) e conferir se a sessão lê histórico oculto.
- Testes: `npm test` = 178 (8 do banco em `supabase/tests/lastfm-conexao.test.ts`, 10 do cookie em `auth-state.test.ts`).

**Autorização testada de verdade (27/11):** o Gabriel criou uma conta com o próprio e-mail e autorizou o perfil dele (o perfil ficou ligado à conta e a busca entrou na fila). Lia é uma das contas fictícias da semente do projeto de teste (`npm run db:semear`), usada só para clicar em "Conectar". Na primeira tentativa apareceu "Ops" sem motivo conhecido; agora as rotas registram o motivo de cada falha no log do servidor (`[lastfm/callback] …`).

**Parte 4 pronta (fila e gravação):**
- Migração `20261127140000_fila_sincronizacao.sql`: `claim_sync_job()` (um trabalho por vez, `for update skip locked`; trabalho parado há 15 min volta), `finish_sync_job()` (done → estado "ok" e última sincronização; retry → volta para a fila na hora marcada, estado "error/temporary" com a próxima tentativa; failed → "error/permanent"), `request_resync()` ("Tentar novamente": só o dono, com Last.fm conectado, depois de falha, 15 min desde a última tentativa, em `app_limits`), `lastfm_session_key()` (só o servidor). Colunas novas: `sync_state.progress_done/progress_total`, `sync_jobs.started_at`, `items.image_checked_at`.
- `server/sync/worker.ts` (`SyncWorker`): backfill busca as semanas fechadas que faltam (da mais antiga para a mais recente), grava itens (só os do top 25), aliases, MBIDs e os rankings da semana, e atualiza o progresso; continua de onde parou depois de uma falha. Falha temporária: nova tentativa em 5, 15, 60, 180 min e depois a cada 6 h (`SYNC_RETRY`, **valores propostos em uso**); no erro 29, nunca antes do fim da pausa. Artista novo: foto pelo Deezer (`server/images/deezer.ts`).
- `server/sync/supabase-store.ts`: leitura e gravação no Supabase. Semana gravada pelo backfill entra em `weeks` como "closed" (são semanas passadas; o "em fechamento" é da parte 5).
- `npm run sync:rodar`: roda a fila até esvaziar. `SYNC_HISTORY_WEEKS=5` (só no projeto de teste) busca só as últimas 5 semanas.
- Testes: `npm test` = 204 (12 da fila no banco, 10 do processador, 4 da sugestão de @).

**Rodado de verdade (27/11):** migração aplicada no `univer25-test`; `SYNC_HISTORY_WEEKS=5 npm run sync:rodar` com a conta do Gabriel (perfil1): 1 trabalho, 16 requisições, 53 s; 5 semanas × 3 categorias gravadas; estado "ok" com a última sincronização; foto do Deezer em 68 de 80 artistas; capas em 100% das músicas e álbuns.

**Cadastro com "Seu perfil" (27/11, decidido em regras › Amizade e perfil):** Criar conta → Confirmar e-mail → Autorizar Last.fm (opcional) → **Seu perfil** (nome, @ e foto sugeridos pelo Last.fm, editáveis; sem Last.fm, na mão) → Dashboard. `components/auth/ProfileStep.tsx`; rota `/api/lastfm/perfil` (GET sugestão pelo `user.getInfo`; POST usa ou tira a foto do Last.fm, sempre buscada pelo servidor); `suggestHandleFromLastfm` em `domain/profile-rules.ts`; botão "Usar a foto do Last.fm" na Configuração. Conferido no navegador o caminho sem Last.fm (erros de nome vazio e @ em uso, Dashboard no fim). O caminho com Last.fm só foi conferido no servidor (`user.getInfo` de perfil1 traz nome real, @ e foto); a tela com a sugestão precisa de uma autorização de verdade.

**Conta de teste com dados reais (27/11):** o Gabriel apagou a conta dele pelo app. `npm run lastfm:ligar-teste -- <usuários>` (só no projeto de teste) cria `<usuário>@univer25.test` com a senha das contas de teste (`src/data/fixtures/accounts.ts`), nome/@/foto do Last.fm, liga o perfil **sem autorização** (só a chave da API, perfil público) e busca o histórico (`SYNC_HISTORY_WEEKS=5` para 5 semanas). Criada `perfil1@univer25.test` (5 semanas). Conferido no navegador: perfil com nome, @perfil1, foto do Last.fm, 335 plays na semana, Top 1 com foto do Deezer e capas.

**Parte 5 pronta (rotina semanal, fechamento e charts congelados):**
- Migração `20261127150000_rotina_semanal.sql`: `open_week` (cria a semana "em fechamento" e põe na fila, uma vez, quem tem `sync_enabled`), `mark_week_unavailable` (prazo de 48 h: fecha sem dados), `save_group_week_chart` (chart, itens, ouvintes e quem contou, de uma vez; recusa regravar congelado), `close_week`. Coluna `lastfm_connections.sync_enabled`: **false nas contas fictícias da semente** (usuários inventados podem existir no Last.fm); `db:semear` grava false e apaga/recria os grupos (charts congelados só saem assim).
- `server/sync/routine.ts` (`runRoutine`, idempotente): abre a semana que acabou, processa a fila até o limite de tempo, procura fotos que faltam, aplica as 48 h, grava e congela o chart de cada **grupo iniciado** quando todos os membros que contam têm o ranking (sem Last.fm conta sem dados; semanas antigas sem chart também), e fecha a semana quando ninguém mais está pendente. Rascunho continua calculado na hora. Regras puras em `domain/week-closing.ts`.
- Rota `/api/sync/rotina` (`Authorization: Bearer SYNC_CRON_SECRET`, ~45 s por chamada) para um agendador chamar a cada 5 min quando o app for publicado (**agendador ainda não configurado**). Comando `npm run sync:rotina` (sem limite de tempo).
- Telas (5b): `data/remote-store.ts` lê os charts gravados e as semanas em fechamento; `repository.ts` usa o chart gravado nos grupos iniciados (`domain/stored-charts.ts` monta o Chart Run com as semanas em volta) e mostra a semana em fechamento como "Semana em fechamento" (o Dashboard resume a última fechada). Resolve a pendência "quem saiu some das semanas antigas no modo real".
- Fotos: artista que já existia sem foto também é procurado no Deezer (na fila, ao entrar num top 25, e na rotina, até 100 por vez). Antes só artista novo era procurado; por isso Beyoncé, Marina Sena etc. (vindos da semente) estavam sem foto. Hoje: 462 de 466 artistas com foto (faltam 宇多田ヒカル, 아이유, Ke$ha — "Kesha" no Deezer — e Ajuliacosta). Imagens do Last.fm em **500×500** (a URL aceita qualquer tamanho: 300 = 16 KB, 500 = 35 KB, 770 = 68 KB, original = 2,4 MB); migração `20261127160000_imagens_500.sql` converteu as gravadas.
- **Rodado no projeto de teste (27/11):** migrações aplicadas; `sync:rotina`: 24 fotos do Deezer e 24 charts congelados (Univerzais 16/10 a 20/11, Lados B e Coral 20/11). Conferido no navegador (gabriel@univer25.test): Univerzais semana 13/11 a partir do chart congelado. A semana 20/11 do Univerzais ficou congelada **vazia** (as contas fictícias não têm dados dela; a semana só existe por causa do perfil1) — esperado com a semente.
- Testes: `npm test` = 224.

**Parte 6 pronta (telas de sincronização):**
- `ui/SyncStatus.tsx`: "Na fila para sincronizar"; "Sincronizando: semana X de Y (N%)" com barra de progresso; falha temporária com a mensagem, "Nova tentativa automática em …" e "Tentar novamente" (só o dono; bloqueado até 15 min depois da última tentativa, com "Disponível em …"); falha permanente com a mensagem (e "Reconectar"). Regras puras em `domain/sync-status.ts`; hora atual só no navegador (`lib/use-now.ts`, por causa do pré-render).
- `LastfmConnection` ganhou `queued`, `progress`, `nextRetryAt` e `lastAttemptAt` (lidos de `sync_state`). "Tentar novamente" chama `request_resync` (mensagens para "too-soon" etc.). Enquanto sincroniza ou espera nova tentativa, Dashboard e Configuração releem o banco a cada 10 s (`data/use-sync-polling.ts`).
- Rodapé: "Dados musicais: Last.fm. Fotos de artistas: Deezer." (crédito exigido pelos termos do Last.fm).
- Fotos com nome diferente no Deezer (Ke$ha × Kesha, 宇多田ヒカル × Hikaru Utada, Ajuliacosta × AJULLIACOSTA): aceitas só com 3+ músicas mais tocadas em comum com o Last.fm (ver regras › Imagens). As 4 ganharam foto no projeto de teste.
- Conferido no navegador (build de produção): todos os estados na página `/design-system` e o crédito no rodapé. **Não visto ao vivo:** a barra andando numa sincronização real (a de 5 semanas leva ~15 s).
- Testes: `npm test` = 232.

**Parte 7 pronta (teste com 4 perfis reais num grupo):**
- Contas de teste (senha em `TEST_ACCOUNT_PASSWORD` do `.env`; antes, nas fixtures): `perfil1@`, `perfil2@`, `perfil3@` e `perfil4@univer25.test`. perfil1 e perfil4 com 5 semanas; **perfil2 e perfil3 foram ligadas com o histórico inteiro** (99 semanas, desde 03/01/2025), sem `SYNC_HISTORY_WEEKS`.
- `npm run grupo:teste -- 2026-10-23 perfil1 perfil2 perfil3 perfil4` cria o grupo iniciado "Teste Last.fm" (`/grupo/teste-lastfm`, Top 10, desde 23/10); `sync:rotina` gravou e congelou 15 charts (5 semanas × 3 categorias).
- **Conferência:** os charts gravados batem com os montados direto do Last.fm na parte 2 em **145 de 150 linhas**. As 5 diferenças: 4 vêm de **um scrobble que sumiu do Last.fm** entre as duas buscas ("IZA — Girassol (Outro)", semana 20/11: IZA 86 → 85, ZAZA 68 → 67, troca de lugar entre Girassol e Postura) — mudança posterior que o congelamento protege; 1 é a grafia exibida ("Dancing On My Own" × "on"), pela regra da primeira aparição (`[DECIDIR]` do nome exibido).
- **Achado de desempenho:** com o histórico desde 2025, a regra de acesso "perfil completo" rodava por linha e as leituras estouravam o tempo do banco (14 mil posições em 71 s e depois erro 57014). Migração `20261127170000_desempenho_rankings.sql`: mesma regra, calculada uma vez por consulta (`private.full_profile_ids()`); quebrar a função de propósito derrubou 4 testes de permissão. Leitura completa: **71 s+erro → 5 s**. Também: ordem fixa na paginação (`remote-store`), itens lidos em lotes paralelos e a atualização automática lendo só o estado da sincronização (`refreshSyncStatus`).
- Conferido no navegador (build de produção, perfil1@): Dashboard com o resumo do grupo (Charli xcx, Postura, WORST GIRL IN AMERICA) em ~9,6 s sem erros; tela do grupo com a semana #5 congelada (Charli xcx 48 pts, movimentos, pico, semanas, avatares dos 4).

**Publicado no ambiente de teste (27/11/2026):** https://univer25-teste.vercel.app (Vercel, projeto ligado ao GitHub `gobruel/novouniverz25`, branch `main`; cada envio publica). Usa o Supabase `univer25-test`. Variáveis: as do `.env` com `APP_URL` e `LASTFM_CALLBACK_URL` apontando para o endereço publicado, mais `CRON_SECRET`. **Variáveis `NEXT_PUBLIC_` só valem depois de um novo deploy.** Conferido: login com conta de teste, Dashboard do "Teste Last.fm" em 1,4 s, `/api/sync/rotina` e `/api/sync/acordar` recusam sem segredo/login (401), `/api/lastfm/conectar` responde. `LASTFM_CALLBACK_URL` corrigido e conferido (retorno para o endereço publicado). **Não conferido:** o agendador diário (ver em Vercel › Settings › Cron Jobs; dá para rodar na hora com "Run"), os e-mails do Supabase com o endereço novo.

### Pendências da etapa 2

- ~~Carregar sob demanda~~ **(feito em 27/11):** o app lê o índice leve de semanas com dados de quem a pessoa vê e as posições só de: a própria pessoa (todas), grupos em rascunho (membros desde a data inicial), semanas de grupo iniciado ainda sem chart gravado e, dos outros, a última semana fechada e a última com dados (top 5, Match, plays). `data/ranking-slices.ts` (puro, com testes) e `catalog.rankingIndex` / `userWeeksWithData`. Dashboard da perfil1@: **9,6 s → 1,2 s**; conferidos no navegador o chart do grupo, a aba Membros (plays) e o perfil visitado (top 5 e Match). Pior caso medido: conta com 99 semanas próprias lê as 7.106 posições dela em ~2,4 s (dá para paralelizar as páginas se pesar).
- **Agendador (resolvido na publicação, 27/11):** `vercel.json` chama `/api/sync/rotina` uma vez por dia (03h05 UTC); conectar o Last.fm (`/api/lastfm/callback`) e "Tentar novamente" (`/api/sync/acordar`) acordam a fila com `after()` (`server/sync/trigger.ts`); a rotina se chama de novo se o tempo acabar com trabalho na fila. Segredo: `CRON_SECRET` (ou `SYNC_CRON_SECRET`).
- **Ritmo da fila por processo:** com várias instâncias do servidor ao mesmo tempo, o ritmo de 2 req/s precisa ser coordenado.
- **Histórico oculto (perfil-oculto, 27/11):** sem autorização, `user.getRecentTracks` dá erro 17 (vira "histórico privado"), mas os charts semanais prontos e o top de artistas continuam públicos. Falta testar **com a autorização** da própria pessoa (a sessão assinada pode liberar o histórico). Autorização real com histórico oculto ainda não testada; o "Ops" da primeira autorização do Gabriel não teve causa conhecida (agora o servidor registra o motivo).
- `[DECIDIR]` em aberto: nome exibido (primeira grafia × mais recente), artista de álbuns/músicas sem MBID com artista combinado, renovação das imagens, Editar chart.
- Reconectar uma conta da semente (com `sync_enabled = false`) não religa a busca; só afeta o projeto de teste.

**Até a parte 4, nada processava a fila:** "Sincronização em andamento" significava só "na fila".

**Para depois (anotado do teste do Gabriel, 27/11):** ~~progresso em porcentagem~~ (feito na parte 6); revisar o fluxo Criar → Verificar e-mail → Autorizar Last.fm → Dashboard quando o login for refeito; o que mostrar quando a pessoa não autoriza (hoje: "A autorização no Last.fm não foi concluída").

**Limitações conhecidas:** o ritmo de 2 req/s vale por processo (a fila da parte 4 precisa coordenar entre instâncias); a pausa do erro 29 fica em 8 min depois do 4º erro seguido; a chamada assinada com `sk` ainda não foi testada de verdade (parte 3).

## Fase 2 › etapa 1 — contas, grupos e regras de acesso no Supabase (27/11/2026)

Pronta. Sem Last.fm (a conexão aparece como "em breve" no modo real).

**Decisões** (registradas): tabela "quem pode ver o quê" em `regras-do-univer25.md` › Privacidade e exclusão; ambientes, migrações, alterações pelo banco, limites e e-mail em `prioridades.md` › Decisões da Fase 2.

**Banco** (`supabase/migrations/`, aplicadas no projeto `univer25-test`): tabelas (perfis, prévia pública × perfil completo, amizades, Last.fm e sincronização, semanas, itens, MBIDs, aliases, rankings do usuário, grupos, convites, membros com histórico, charts congeláveis), regras de acesso (o navegador só lê), funções que alteram dados (`create_group`, `join_group`, `start_group`, `leave_group`, `remove_member`, `transfer_admin`, `delete_group`, amizade, perfil, `delete_account`…), `app_limits()` e permissões do servidor.

**Testes:** `npm test` = 113 (76 do motor + 37 de permissão em `supabase/tests/`, no PGlite, com as mesmas migrações; o "servidor" roda como `service_role`). Quebrar uma regra de acesso de propósito faz testes falharem (conferido).

**Comandos novos** (só rodam se `NEXT_PUBLIC_SUPABASE_URL` for o projeto de `SUPABASE_TEST_PROJECT_REF` no `.env`):
```
npm run db:migrar    # aplica as migrações no projeto ligado (hoje: univer25-test)
npm run db:conferir  # 12 conferências de acesso pelo Auth + API reais, com contas temporárias
```

**App:** `NEXT_PUBLIC_DATA_MODE=simulado` (ou sem chaves) mantém o modo simulado. No modo Supabase: `lib/supabase.ts` (cliente), `data/remote-store.ts` (lê o que a pessoa pode ver e entrega no formato do banco simulado; as telas não mudaram), serviços `supabase-*`, `SessionGate` (manda para `/entrar?voltar=`), `/auth/retorno` (links do e-mail), `/redefinir-senha`, `/api/conta/excluir` (apaga o login com a chave de serviço, só de quem já passou por `delete_account`). Perfil visitado abre sem login (prévia). Prévia do convite mostra só o número de membros (nos dois modos).

**Conferido no navegador (build de produção, Supabase de teste):** login (certo e errado), voltar para a tela pedida, Dashboard e Grupo com chart do banco, grupo privado, grupo inexistente, perfil completo, prévia com pedido pendente, sair, visitante, cadastro (e-mail já usado e novo), entrar por convite, apagar conta (login apagado, "Usuário removido", saída registrada).

**Não conferido:** o e-mail de recuperação de senha e o de confirmação (o envio gratuito do Supabase só manda para a equipe do projeto e a confirmação está desligada no teste). Para testar: pedir a recuperação com o seu próprio e-mail cadastrado no projeto.

**Cuidado ao conferir no painel do navegador:** com o painel escondido, as rotas dinâmicas (`/grupo/…`, `/perfil/@…`, `/convite/…`) ficam em "Abrindo…" ao recarregar, porque a troca do conteúdo espera `requestAnimationFrame`. Não é bug do app: navegar por dentro do app ou deixar o painel visível resolve.

**Pendências:** cartão mais estilizado da prévia do perfil (hoje usa o cabeçalho do perfil visitado); charts fechados ainda são calculados no navegador a partir dos rankings (gravar e congelar no servidor entra com o Last.fm; até lá, quem saiu do grupo some das semanas antigas no modo real, porque os rankings dele deixam de ser visíveis); `group_access` revela se um endereço de grupo existe (aceito para manter a tela "grupo privado"); rascunho parado (avisos e exclusão) ainda sem rotina; projeto de produção sem migrações (aplicar só quando for publicar).

## Como rodar

```
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção (precisa do .env com o Supabase)
npm run start      # serve o build (o painel do navegador tem a configuração "prod" na porta 3005)
npm run lint
npm test           # testes do motor (Vitest), uma vez; `npm run test:watch` fica observando
npx tsc --noEmit   # checagem de tipos (rodar depois de um build, dev ou `npx next typegen`)
```

O Next só permite **um** `next dev` por pasta. Se outra sessão já deixou um rodando, ele é reaproveitado (e, às vezes, o CSS dele fica desatualizado com classes novas). Para fechar: Ctrl+C no terminal que o abriu, ou `taskkill /PID <pid do npm run dev> /T /F`. Para conferir o visual com certeza, rode `npm run build` e use a configuração "prod".

Stack: Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS 4. Ícones: `lucide-react`.
Leia `AGENTS.md`: esta versão do Next tem mudanças; a documentação certa fica em `node_modules/next/dist/docs/`.

Repositório: https://github.com/gobruel/novouniverz25 (privado). Branch `main`.

## Fase 1 › Parte C — teste pequeno com o Last.fm (27/11/2026)

Feito fora do app, em `lastfm-teste/` (README, scripts e **`relatorio.md`**, o relatório com resultados, riscos e recomendação). Nenhuma tela, nem o motor, foi alterado; os scripts importam `src/domain` direto. Três perfis públicos, um privado e um inexistente, semanas 13/11 e 20/11. Perfis reais ficam em `lastfm-teste/perfis.local.json` e os resultados em `lastfm-teste/saida/`, os dois fora do Git.

**Conclusão:** a coleta é viável. A janela exata (sexta 00h até a próxima sexta 00h, sem incluir o fim) funciona; o ranking do motor bateu com o do Last.fm. Medidos e registrados em `regras-do-univer25.md`: limite de requisições, perfil privado, MBID, grafias, imagens e janela.

**`[DECIDIR]` novos** (em `regras-do-univer25.md`): ritmo da fila, fonte da coleta (histórico × charts prontos), artistas combinados e artista do álbum (o empate no fim do top 25 foi decidido depois, ver abaixo).

**Depois do relatório (27/11):** decidido que o UNIVER25 é sem fins comerciais (termos do Last.fm). Decidido também que o empate do ranking individual segue o desempate do grupo (plays, depois alfabético; posição e pontos não mudam) e que 03/01/2025 é a data inicial mais antiga permitida, não a obrigatória (custo medido: ~1 MB e 100 a 300 requisições por usuário). Medido que o MBID, quando vem, é confiável e já junta álbuns com artistas combinados. Novo `[DECIDIR]`: fonte das imagens e renovação da foto de artista (Fase 2). A testar: se a autorização lê um perfil com histórico oculto.

**Não testado:** o fluxo de autorização com uma pessoa clicando em "autorizar" (só a assinatura com o segredo foi conferida) e a frequência de scrobbles atrasados.

## Fase 1 › Parte B — motor do chart (27/11/2026)

Pronta. O chart dos grupos é **calculado pelo motor** a partir dos rankings individuais da fixture; `fixtures/charts.ts` (provisório) foi apagado. Antes de apagá-lo, o resultado do motor foi comparado com ele: as 24 combinações grupo × semana × categoria saíram idênticas (posições, pontos, plays, ouvintes, movimentos, pico, semanas, Chart Run, estatísticas e membros indisponíveis). O visual não mudou; só sumiu a nota "chart provisório, a partir de dados fictícios" (Grupo e Dashboard), porque o motor entrega `provisional: false`.

| Arquivo | O que faz |
|---|---|
| `domain/chart-engine.ts` | Quem conta em cada semana (`countsFromWeekStart`, `membershipCountsInWeek`, `countingMemberIds`), ranking do grupo com pontos e desempate (`rankGroupWeek`), charts de todas as semanas (`buildGroupCharts`, corta no Top N) |
| `domain/chart-history.ts` | NEW/RE/subida/queda/estável, pico, semanas no chart, Chart Run e estatísticas da semana. Usado pelo grupo e pelo chart pessoal |
| `domain/weekly-ranking.ts` | Semana de um instante (Brasília), agrupar reproduções por semana, ranking individual (top 25), pontos 25→1 |
| `domain/item-identity.ts` | Nome normalizado, chave do item (artista + título para músicas e álbuns), reconhecimento por MBID ou grafia (`resolveItemId`), aprender MBIDs e grafias novas (`learnIdentifiers`), desempate alfabético (`compareItemsByName`) |
| `domain/scrobble-source.ts` | Interface `ScrobbleSource` (a fonte Last.fm entra na Parte C) |
| `data/fixture-scrobble-source.ts` | Fonte fictícia: rankings e falhas de sincronização da fixture |
| `data/repository.ts` | `getGroupWeekChart` chama o motor e guarda o resultado enquanto o grupo não muda (no rascunho, cada entrada ou saída recalcula) |
| `fixtures/rankings.ts` | Ganhou `syncFailures` (Theo, 13/11) |

**Testes** (`npm test`, Vitest, 76 casos em 5 arquivos): `src/domain/__tests__/` (motor, semanas e ranking, identidade, chart pessoal e exibição) e `src/data/__tests__/fixture-charts.test.ts` (o motor aplicado à fixture). Para conferir que os testes pegam erro, a regra de pontos foi quebrada de propósito uma vez: 6 testes falharam; voltou ao normal.

**Mudanças de comportamento a saber:**
- Grupo criado na simulação com data inicial no passado agora **tem chart** (o motor calcula com os rankings dos membros). Antes ele mostrava "Dados indisponíveis"; esse estado continua no código para o chart real que ainda não fechou, mas a simulação não tem mais um jeito de mostrá-lo.
- Entrar num rascunho na simulação agora recalcula o chart de verdade.
- `@types/node` subiu para a versão 24 (exigência do Vitest). O alias da fixture virou "Act II: Cowboy Carter" (a normalização sozinha já une "COWBOY CARTER").

**Decidido nesta etapa (27/11)** e registrado em `regras-do-univer25.md` › Cálculo do ranking e Identidade dos itens: estar no chart = estar no Top N exibido; conta quem é membro no fechamento da semana e quem sai some só das semanas novas (também no rascunho); desempate final por artista e depois ID interno; músicas e álbuns identificados por artista + título.

**Decidido depois (27/11):** empate no ranking individual usa o desempate do grupo; o histórico de um item não se divide (cada item guarda todos os MBIDs e grafias já vistos; grafia nova reconhecida por MBID vira alias automático). **`[DECIDIR]` em aberto:** nome exibido quando o Last.fm muda a escrita (primeira aparição ou a mais recente).

## Fase 1 › Parte A — andamento

| Etapa | Situação |
|---|---|
| 1. Base visual (tokens, componentes, página interna) | Pronta |
| 2. Landing, cadastro, login e recuperação de senha (simulados) | Pronta |
| Fixture: rankings individuais e chart provisório | Pronta |
| 3. Dashboard e grupos (criar, entrar, trocar grupo, rascunho/iniciar) | Pronta |
| 4. Tela de Grupo (Chart, Feed/Conquistas em estrutura, Membros, Configuração) | Pronta |
| 5. Perfil pessoal (resumo, chart pessoal, Amigos, Configuração) e menu do avatar | Pronta |
| 6. Perfil visitado, amizade (pedido + aceite) e balão de interação (visual) | Pronta |
| 7. Decisões fechadas (27/11), encontrar amigos, remover membro, Suporte, Termos, Privacidade e fim do cadastro | Pronta |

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
| `/perfil` | Perfil pessoal. Query: `?aba=` (conquistas, amigos, configuracao), `?categoria=`, `?semana=`, `?editar=1` (abre o formulário). Aberto pelo menu do avatar |
| `/perfil/USUARIO` | Perfil visitado (aceita `@`). Completo para amigos ou quem divide grupo; senão, só nome, @ e botão de amizade. O próprio @ leva a `/perfil` |
| `/grupo/IDENTIFICADOR` | Tela de Grupo. Query: `?aba=` (feed, conquistas, membros, configuracao), `?categoria=` (musica, album), `?semana=w-AAAA-MM-DD`. Sem parâmetro: Chart, artistas, semana mais recente |

`/suporte` (FAQ como no Figma; Tutoriais e Abrir ticket "em breve"), `/termos` e `/privacidade` (versões provisórias que resumem as regras decididas; texto final depende de revisão jurídica). O login leva ao Dashboard; o fim do cadastro cria a conta no banco simulado e abre o Dashboard vazio dela. "Abrir grupo", "Ver chart completo" e as setas dos cards "Top 1" do Dashboard abrem a tela de Grupo (as setas já na categoria).

## Onde está cada coisa

```
src/
  app/                  rotas (uma pasta por rota) e globals.css (tokens + escala tipográfica)
  components/
    ui/                 componentes reutilizáveis (Button, IconButton, Card, Tabs, SegmentedControl,
                        TextField/PasswordField/SearchField, Checkbox, Alert, Modal/ConfirmDialog,
                        Avatar/AvatarStack, CoverImage, MovementBadge, Tag/FilterChip, Stat/CountTile,
                        EmptyState, Spinner/Skeleton, SyncStatus, Popover, Switch, SettingsCard)
    layout/             Header, Footer, PageLoadingBar, UserMenu (menu do avatar), AccountHeader (páginas abertas)
    brand/              Logo (provisório, em texto)
    landing/            ProductPreview, HowItWorks
    auth/               AuthShell, SignUpFlow, LoginForm, RecoveryFlow, ProfileStep, AuthReturn
    dashboard/          DashboardScreen, WeekSummary, TopItemCard, StartGroupDialog, GroupsSection,
                        GroupCard, CreateGroupForm, JoinGroupFlow, InviteScreen, GroupSwitcher,
                        LastfmCard
    group/              GroupScreen (rota, abas, grupo inexistente/privado), GroupHeader, ChartTab,
                        WeekPicker + WeekCalendar (setas e "Histórico" em calendário), ChartToolbar (busca,
                        Filtro com "Ouvido por", Ajuda), ActiveFilters, ChartRow, ChartItemDetails (estreia,
                        Top N, Chart Run), ItemInteraction (balão), ChartSidebar (coluna reservada), ChartStates,
                        MembersTab (remover membro), SettingsTab, ComingSoonTab (Feed/Conquistas), group-url
    profile/            ProfileScreen, ProfileHeader, ProfileIdentity, ProfileWeekSummary, PersonalChartTab, ProfileSettingsTab,
                        FriendsTab (encontrar amigos, pedidos), FriendButton, InviteToGroup, VisitedProfileScreen
    support/            SupportScreen (FAQ)
    legal/              LegalPage (Termos e Privacidade provisórios)
  domain/               types.ts, constants.ts, auth-validation.ts,
                        group-rules.ts (sexta mais próxima, próxima semana inteira, bloqueios de entrada,
                        limite, quem pode iniciar, leitura de código/link),
                        chart-view.ts (busca por item/artista, filtros e etiquetas, células do Chart Run com
                        semanas fora agrupadas, estreia, semanas no Top N; só lê o chart pronto),
                        week-calendar.ts (semana do chart de um dia, mês em grade domingo→sábado),
                        personal-chart.ts (chart pessoal: movimento, pico, semanas, Chart Run),
                        profile-rules.ts (validação de nome/@, bloqueio de exclusão de conta),
                        social-rules.ts (amizade, quem vê o perfil, grupos em comum, Match e frase)
  data/
    repository.ts       único ponto de acesso aos dados para as telas
    store.ts            banco em memória: o que a pessoa logada vê no Supabase (preenchido pelo remote-store)
    remote-store.ts     leitura do Supabase (carregamento sob demanda com ranking-slices.ts)
    use-store.ts        hook que faz as telas acompanharem o banco em memória
    categories.ts       categorias e rótulos (Artista/Música/Álbum)
    coming-soon.ts      blocos "Em breve" da coluna ao lado do ranking
    group-summary.ts    resumo semanal do grupo para o Dashboard (lê o chart pronto, não calcula)
    group-chart.ts      semana do grupo para a tela de Grupo: "ok", "no-history" (nenhum dado) ou
                        "unavailable" (semana fechada sem chart); plays por membro
    personal-chart.ts   semanas e chart pessoal, resumo do perfil
    social.ts           amigos, pedidos, sugestões, busca por @, top 5 e Match do perfil visitado
    interactions.ts     reações e comentários de um item (vazio até a Fase 3)
    support.ts          perguntas do FAQ
    landing.ts          textos e dados de demonstração da Landing
  services/             auth.ts (Supabase Auth e autorização no Last.fm), groups.ts (funções do banco: prévia,
                        entrar, criar, iniciar, editar, entradas, administração, remover membro, sair, excluir),
                        charts.ts (semana do grupo e pessoal), session.ts (grupo principal),
                        profile.ts (editar perfil e e-mail, Last.fm, apagar perfil, sair), social.ts (pedidos de amizade)
  lib/                  cn (classes), format (datas em horário de Brasília), supabase (cliente do navegador),
                        use-now, use-stored-toggle (liga/desliga lembrado no navegador)
  server/               só no servidor: lastfm/ (cliente, fonte, autorização), sync/ (fila, rotina), images/ (Deezer)
```

## Convenções adotadas

- Tokens de cor no `@theme` de `globals.css` (amostrados das capturas do Figma). Usar classes como `bg-primary-500`, `text-fg-muted`, `bg-move-up`.
- Escala tipográfica como utilitários: `text-display`, `text-h1`…`text-h4`, `text-body1`…`text-body4`, `text-label1`…`text-label3`.
- **Open Sans só nos títulos de destaque** (decidido em 28/11/2026): `text-display`, `text-h1` e o que leva `font-display` (título da Landing e das seções dela, nome do grupo e do perfil, "Semana #N", "Oi, …!", "Escolha um grupo", Entrar/Criar conta, Suporte e páginas legais). `text-h2`…`text-h4`, nomes de item, posições, cards de grupo (inclusive o nome do grupo no Dashboard), modais e estados vazios usam **Geist** 800/900. Texto corrido em Geist; datas e metadados em Geist Mono.
- **Botões em peso Medium (500)**.
- A linha roxa no topo é a **barra de carregamento da página** (`PageLoadingBar`), não um enfeite. Para navegação por código, chamar `startPageLoading()`.
- Dados fixos ficam em `src/data/`, nunca dentro dos componentes. Limites ficam em `src/domain/constants.ts`.
- **Chart do grupo:** grupo iniciado usa o chart gravado e congelado pelo servidor; rascunho e semanas sem chart gravado são calculados pelo motor a partir dos rankings individuais.
- **Estados da tela de Grupo:** carregamento (esqueleto), erro ("Tentar novamente"), "Poxa, nenhum dado", "Dados indisponíveis", "Nada por aqui" (busca/filtros), grupo privado, grupo inexistente e "Semana em fechamento".
- **Filtros do chart:** tudo vale na hora, sem "Aplicar". A busca procura no nome do item e do artista (sem acento e sem maiúsculas). O painel tem Estatísticas (mostrar/ocultar no card), Movimento e "Ouvido por" (membros ativos; mostra itens no top 25 de quem foi marcado). Os filtros valem enquanto a tela está aberta e não vão para a URL.
- **Calendário ("Histórico"):** calendário comum, de domingo a sábado. Cada dia é um botão que abre a semana do chart que o contém; a semana (sexta a quinta) fica destacada em duas linhas, e o rodapé mostra "Semana #N · datas". Dias sem chart fechado ficam apagados. Não há calendário nas capturas do Figma.
- **Coluna reservada (`ChartSidebar`):** ao lado do ranking, no Grupo e no Perfil, com cards compactos "Em breve" tracejados e o texto "Chega numa próxima versão" (sem barras que pareçam carregamento). Só aparece no desktop (lg).
- **Chart Run (`ChartItemDetails`):** segue o print aprovado em 26/11: blocos "Top N" compactos (número 32px em fonte de título, roxo 500), células de 32–36px, legenda pequena e o item aberto vira um card (`bg-surface`).
- **Menu do avatar (`UserMenu`):** Exibir perfil, Configurações, Suporte e Sair (volta para a Landing).
- **Perfil:** `components/profile/` (ProfileScreen, ProfileHeader, ProfileWeekSummary, PersonalChartTab, ProfileSettingsTab). Chart pessoal em `domain/personal-chart.ts` (puro) e `data/personal-chart.ts`. Semana vazia = nenhuma categoria com itens (Solange em 23/10; Theo em 13/11). Sem histórico: Bia (conectada) e Lia (sem Last.fm, com botão para a Configuração).
- **Painéis no celular:** Filtro e Ajuda usam `Popover` com `mobileFullWidth` e ocupam a largura da barra; no desktop ficam alinhados ao botão. `Popover` recebe a largura pela prop `width` (o `cn` não mescla classes conflitantes do Tailwind).
- **Números em Geist Mono:** valores de estatísticas, contadores da semana e etiquetas de movimento.

## Decisões tomadas nesta fase

Registradas nos próprios documentos:

- `prioridades.md` › "Decisões da Parte A": stack, blocos do Figma fora da Fase 1, abas "em breve", estatísticas, autenticação simulada, sem login social, recuperação de senha que não revela se a conta existe, textos da Landing aprovados e "é grátis" mantido.
- `regras-do-univer25.md` › Privacidade: idade mínima declarada por **caixa de confirmação**.
- `regras-do-univer25.md` › Ciclo de vida: o grupo nasce com o criador como administrador.
- `regras-do-univer25.md` › Sincronização: membro sem dados na semana só não conta, sem aviso.
- `regras-do-univer25.md` › Plays da semana: soma dos plays de todos os itens do ranking exibido (muda com a categoria e o tamanho do chart).
- `regras-do-univer25.md` › Chart Run: semanas fora seguidas viram uma célula só ("2x").
- `regras-do-univer25.md` › Ouvintes: só como avatares na linha do item (sem lista na expansão).
- `regras-do-univer25.md` › Busca e filtros: busca por item ou artista, filtro "Ouvido por", filtros valem na hora.
- `mapa-de-telas.md` › Grupo › Chart: calendário de semanas no "Histórico".

## Pendências conhecidas

- **Plays e tamanho do chart:** como os plays somam só o ranking exibido, o Univerzais (Top 10) e o rascunho (Top 25) mostram totais diferentes para os mesmos ouvintes. É esperado.
- **Semana vazia:** coberta por um membro (Solange não ouviu nada em 23/10). Nenhum grupo da fixture tem uma semana inteira sem dados, porque os rankings pertencem ao usuário e Gabriel está nos dois grupos. O estado vazio do grupo aparece nos grupos sem semana fechada.
- **Recálculo do rascunho:** resolvido na Parte B (o motor recalcula a cada entrada ou saída).
- **Sem textos de apoio nos tamanhos de chart:** o Figma mostra "Alta rotatividade / Equilíbrio e disputa / Recomendado" para Top 5/10/25. Como os tamanhos agora são 10/15/25 e não há recomendação decidida, os botões mostram só "Top 10/15/25" e nenhum vem marcado.
- **Fora desta etapa (estão no Figma do Dashboard):** "Ouvinte do momento", "+10% mais Pop" (mix de gêneros) e "1 atualiza hoje" (contagem para a próxima atualização) não aparecem. O compartilhar aparece desabilitado.
- **Convite expirado:** o modelo não tem validade de convite; código desconhecido aparece como "Convite inválido ou expirado".
- **Assets do Figma ainda não exportados:** o logo (hoje em texto), os avatares ilustrados (hoje iniciais sobre a cor) e os ícones (hoje Lucide, parecidos com os do Figma).
- **Body 4 da escala tipográfica:** o style guide diz "Black. 45"; usei 12px. Confirmar.
- **Sem tema claro e sem notificações:** os botões aparecem desabilitados. O link do Discord ainda não tem endereço.
- **Testes automáticos:** entraram na Parte B (Vitest). Ver "Fase 1 › Parte B".

### Dúvidas e desvios da etapa 4 (tela de Grupo)

- **Decididos em 27/11** (ver `regras-do-univer25.md` › Grupos, Plays da semana, Match e Amizade e perfil): convite copiado por qualquer membro com as entradas abertas; administrador remove membro (como uma saída); sem aviso de "dados indisponíveis" por membro, só aviso para ressincronizar quando a sincronização falha; plays de uma pessoa pelo top 25 de artistas.
- **`[DECIDIR]` Editar chart:** registrado em `regras-do-univer25.md` › Sem recálculo na v1. Fica para depois.
- **Desvios do Figma aprovados (26/11):** sem botão "Aplicar" nos filtros; calendário no "Histórico"; Chart Run sem lista de ouvintes; números em mono também nos cards; `Alert` menor (14px semibold, ícone 16px; vale para o site todo).
- **"Ouvido por" só com membros ativos:** quem saiu (como Rafa) ou teve a conta removida aparece nos avatares de semanas antigas, mas não está no filtro.
- **Calendário sem captura no Figma:** se existir um calendário no arquivo do Figma, exportar para `design/` e ajustar.
- **Ajuda ("?"):** o texto de exemplo do Figma fala em bônus de repeat e engajamento no feed, que não existem nas regras. O texto escrito explica a pontuação 25→1, desempate, top 25, siglas e Chart Run.
- **Configuração × Figma:** o Figma permite trocar Top 5/10/25 e mostra "Público". Pelas regras, o tamanho (10/15/25) é definido na criação e fica só para leitura, e todo grupo é privado.
- **"Plays/Semana" saiu do topo:** como muda com a categoria, foi para a linha Estreias/Subiram/Saíram do chart. "Semanas" e "Membros" ficaram no topo.
- **Fora da Fase 1 (estão no Figma do Grupo):** Mix de gêneros, Match do grupo, Maiores ouvintes da semana, Exportar/playlist e "Próxima Atualização" (coluna reservada). Compartilhar fica desabilitado.
- **Excluir grupo:** pede o nome do grupo e avisa que os membros serão notificados, mas o aviso real depende das notificações (Fase 3).
- **Top 15 sem dados:** nenhum grupo de 15 tem semana fechada na fixture; o corte por tamanho (`visibleEntries`) vale para 10, 15 e 25.
- **Etiquetas "Top N" na expansão:** mostra Top 1, 5, 10 e o tamanho do grupo (no Figma: 1, 5, 10, 25).

### Revisão visual contra o Figma (26/11)

Revisadas Landing, cadastro, login, recuperação, Dashboard, convite e Grupo (Chart, Membros, Configuração) em 1440px e 375px: estouro horizontal, contraste (WCAG AA), nomes acessíveis, `alt`, alvos de toque, teclado (abas com setas, Esc no Filtro devolve o foco), textos longos e telas sem dados. Corrigido:

- Cabeçalho na ordem do `cabeçalho.jpeg`: seletor de grupo, tema, notificações e **avatar por último** (`Header` ganhou a prop `avatar`).
- Título da Landing em 2 linhas no desktop, como no `home.jpeg` (`max-w-5xl`).
- "Definir como principal" com contraste 3,45:1 → `text-fg-muted` sem transparência.
- Botão "Mostrar senha" com área de toque maior (sem mudar o visual).
- Rodapé: links numa linha só no celular e área de toque de 24px.
- Textos cortados por reticências (nome do item e do artista no chart, nome do grupo, tagline, membro) mostram o texto completo em `title`.

Sem correção (já combinados ou fora desta etapa): rótulos dos campos de login seguem o Label 1 do style guide (Semibold 16), mais pesado que na captura; selo "Top 10" no lugar de "Grupo 01"; blocos do Figma fora da Fase 1.

- **Amizade:** `fixtures/friendships.ts`, `domain/social-rules.ts` (status, quem vê o perfil, grupos em comum, Match), `data/social.ts` e `services/social.ts`. Gabriel tem 7 amigos, um pedido recebido (Bia) e um enviado (Lia). Lucas (Match alto), Luiza (alfabetos diferentes), Laura (sem a última semana) e Otávio (sem dados) existem só para o perfil visitado. O banco simulado passou para `univer25.mock.v2`.
- **Balão de interação:** `ItemInteraction` + `fixtures/interactions.ts` (Univerzais, semanas 06/11 e 13/11). Só visual: reagir e enviar desabilitados. O item aberto (Chart Run ou Interação) vira card sem deslocar o conteúdo (`ChartRow` usa o mesmo espaçamento aberto e fechado).
- **Membros → perfil:** avatar e nome de cada membro (e de cada amigo na aba Amigos) abrem o perfil.
- **Encontrar amigos:** `findPersonByHandle` (@ exato) e `friendSuggestions` (quem divide grupo e não tem pedido) em `data/social.ts`; botão de amizade em `FriendButton`.
- **Remover membro:** `groupService.removeMember` + confirmação na aba Membros (só o administrador vê).
- **Convidar para um grupo** (perfil visitado): `InviteToGroup` copia o link de um dos seus grupos com entradas abertas.
- **Roxo de texto:** `primary-300` (#A66BFF) em "Semana #N", "Estreia #N" e números do Chart Run; fundos e etiquetas seguem `primary-500`. O logo continua no roxo da marca.
- **Cadastro:** `createSimulatedAccount` (`services/session.ts`) cria o usuário (nome = começo do e-mail; @ único) e entra com ele. Ele aparece em "Ver como" enquanto for a sessão.

### Pendências que seguem abertas

- **Testes que ainda faltam:** `profile-rules.ts`, `social-rules.ts` (inclusive `matchLabel`) e `week-calendar.ts`. Motor, `buildPersonalWeekChart`, `chart-view.ts` (Chart Run, estreia, Top N) e as datas de `group-rules.ts` já têm testes.
- **Fase 3:** desfazer amizade, bloquear e denunciar; Comparar com amigo; convite para grupo por notificação interna (a pessoa recebe o aviso na plataforma e aceita ali, além do código e do link); reagir e comentar de verdade; Tutoriais e ticket do Suporte; opções de privacidade; Últimas conquistas e Exportar.
- ~~**Etiquetas de movimento:** branco sobre vermelho/laranja dá 3,9:1~~ resolvido em 28/11 (texto escuro).
- **Assets do Figma:** logo, avatares ilustrados e ícones ainda precisam ser exportados para `design/` ou `public/`.
- **Termos e Privacidade:** texto provisório; precisa de revisão jurídica (LGPD) antes do lançamento.

## Próximo passo

**Fase 3 — planejamento feito (28/11):** decisões em `regras-do-univer25.md` › Social da Fase 3 (e Match do grupo); 13 fatias em `prioridades.md` › Plano da Fase 3. Fora da Fase 3: Comparar com amigo, compartilhar/exportar, Conquistas, tema claro, Editar chart, ticket. Fatias 1, 2 e 12 prontas (ver no topo). **Próximo:** lote A (fatias 3 e 4), numa sessão nova.

**Feito em 28/11:** revisão geral antes da Fase 3 (Partes 1 e 2, ver no topo).

**Decidido em 28/11:** terminar a plataforma (Fase 3) no ambiente de teste antes de migrar para produção; o nome novo e o domínio ficam para depois (até lá, UNIVER25). Próxima sessão: Fase 3, começando pelo planejamento das regras com o Gabriel.

**Roteiro da publicação oficial (28/11; passos do Gabriel marcados com G):**
1. G: Vercel › Settings › Cron Jobs › Run em /api/sync/rotina (401 = CRON_SECRET ausente ou curto).
2. G: Supabase (teste) › Authentication › URL Configuration: Site URL = endereço publicado; Redirect URLs = <endereço>/auth/retorno. Testar "Esqueci a senha" com um e-mail seu.
3. G: dona do perfil com histórico oculto cria conta e autoriza o Last.fm (decide o [DECIDIR] do histórico oculto).
4. Nome novo da plataforma (em escolha) → domínio → e-mail.
5. G: Resend: criar conta, adicionar o domínio, copiar os registros DNS para o registrador, criar uma API key. Depois: Supabase › Authentication › SMTP Settings (host smtp.resend.com, porta 465, usuário "resend", senha = API key, remetente no domínio) e ligar "Confirm email". Claude: textos dos e-mails (confirmação, recuperação, troca de e-mail) no tom do app.
6. G: Supabase: criar o projeto de produção (região São Paulo) e passar URL, anon key e service role key. Claude: aplicar as migrações (db:migrar apontando para ele), conferir as regras (db:conferir não grava em produção: rodar só as leituras) e listar as variáveis para a Vercel.
7. G: Vercel: variáveis de produção (as do .env.example, sem SYNC_HISTORY_WEEKS e TEST_ACCOUNT_PASSWORD), domínio em Settings › Domains. Last.fm: trocar o Callback URL para <domínio>/api/lastfm/callback.
8. Termos e Privacidade: revisão jurídica (LGPD), fora do código. **Agora:** retomar a ordem abaixo (conferências do Gabriel, e-mail próprio, produção) e depois a Fase 3.

Fase 2 › etapa 2 (Last.fm real) pronta e publicada no teste. Próxima: **Fase 2 › etapa 3 — fechar a Fase 2**. Ordem sugerida (cada item com plano curto antes, como de costume):

1. **Conferências que dependem do Gabriel** (sem código): rodar o agendador na Vercel (Settings › Cron Jobs › Run; 401 = `CRON_SECRET` faltando ou curto); ajustar Supabase › Authentication › URL Configuration para o endereço publicado e testar a recuperação de senha; a dona do perfil com histórico oculto cria conta no site e autoriza o Last.fm (decide se a sessão assinada lê o histórico oculto; se não ler, vira `[DECIDIR]`: aviso para desligar a opção × usar os charts prontos só nesses casos).
2. **Revisar o fluxo de cadastro e login** (pedido do Gabriel): Criar conta → Confirmar e-mail → Autorizar Last.fm → Seu perfil → Dashboard; o que mostrar se a pessoa não autoriza; comparar com o Figma as telas novas desta etapa (Seu perfil, estados de sincronização, avisos da volta do Last.fm).
3. **Critério de pronto das telas novas:** celular, teclado, contraste e estados (carregamento, vazio, erro) de `ProfileStep`, `SyncStatus`, `LastfmReturnNotice` e "Semana em fechamento".
4. **E-mail de verdade** (ex.: Resend + domínio) e confirmação de e-mail ligada; depois, **produção**: projeto Supabase de produção com as migrações, variáveis de produção na Vercel, domínio. Termos e Privacidade continuam provisórios até a revisão jurídica (LGPD) — fora do código.
5. **Pendências técnicas, se pesar:** paralelizar a leitura das posições da própria pessoa (~2,4 s com 99 semanas); plays por membro em semanas antigas sob demanda; ritmo da fila coordenado entre instâncias (só com escala).
6. **`[DECIDIR]` acumulados** (rever juntos numa sessão curta): nome exibido quando o Last.fm muda a escrita; artista de álbuns e músicas sem MBID com artista combinado; renovação das imagens; Editar chart; histórico oculto (se o teste do item 1 falhar).
7. Depois: **Fase 3** (`prioridades.md`): Feed, comentários e reações, notificações ("chart fechado"), Match do grupo, compartilhar/exportar, bloquear/denunciar, opções de privacidade, Suporte completo.

**Como testar no ambiente publicado:** https://univer25-teste.vercel.app. As 4 contas de teste são `<usuário do Last.fm>@univer25.test` (ex.: `sunpyre@univer25.test`; lista em `lastfm-teste/grupo.local.json`, fora do Git), com a senha de `TEST_ACCOUNT_PASSWORD` (`.env`). São as únicas contas do projeto de teste desde 28/11; grupo "Teste Last.fm" em `/grupo/teste-lastfm`. Comandos úteis: `npm run sync:rotina`, `npm run lastfm:ligar-teste -- <usuários>` (use `SYNC_HISTORY_WEEKS=5`), `npm run grupo:teste -- <sexta> <usuários>`.

## Próximas sessões (instruções combinadas em 28/11/2026)

Ordem sugerida: 2 → 1 → 3 (o redesign é mais barato antes de ter usuários reais; dá para inverter 1 e 3 se houver pressa).

**1. Revisão do front-end e do design system.** Ler CLAUDE.md e docs/passagem.md (topo). Revisão de UX/UI de todo o front-end e do design system, com liberdade para propor uma versão melhorada ou diferente do Figma. Regras: (1) trabalhar no branch `redesign` a partir do `main`; nada vai para o `main` sem aprovação; enviar só o branch, para ver a pré-visualização da Vercel. (2) Diagnóstico sem mexer em código: todas as telas em 1440px e 375px; hierarquia, tamanhos, espaçamento, contraste, consistência, estados, acessibilidade, o que está pesado ou faltando; considerar prioridades.md › Ideias para depois. (3) Proposta de direção visual (tokens e componentes-chave) com 2 ou 3 telas antes/depois; perguntar antes de seguir. (4) Implementar por partes: tokens → `components/ui` → telas, um commit por parte, com prints. (5) Não mudar regras, banco nem textos de regra; o que pedir regra vira `[DECIDIR]`. (6) Conferir no navegador (build de produção), tsc, lint, testes, passagem.md e link da pré-visualização.

**2. Plano do que falta.** Ler CLAUDE.md, docs/passagem.md (topo) e docs/prioridades.md. Levantar pendências (`[DECIDIR]`, Adiado, Ideias para depois, "Não conferido"/"Fica para depois" da passagem, Fase 4, revisão jurídica LGPD/termos/idade, segurança: `server-only` e limite do `/api/sync/acordar`, custos e limites de Vercel/Supabase/Last.fm/Deezer, nome e domínio). Separar em antes de lançar / logo depois / mais tarde, com o motivo; propor lotes para o "antes de lançar" (objetivo, arquivos, riscos, testes); listar decisões com recomendação; atualizar prioridades.md. Sem implementar.

**3. Migrar para lançar.** Ler CLAUDE.md e docs/passagem.md (topo). Lançar com o banco limpo: apagar todo e qualquer dado (contas, perfis, grupos, rankings, itens, Feed, notificações, fila, logins do Auth); os dados de teste serão gerados de novo depois, no ambiente de teste. Regras: (1) antes de tudo, mostrar o plano: qual projeto Supabase e qual projeto/domínio Vercel serão a produção (se não existem, perguntar se cria novos ou reaproveita o de teste) e a lista do que será apagado, em qual projeto. (2) Nada destrutivo sem confirmação explícita, passo a passo; conferir nome e ref do projeto antes de apagar. (3) Checklist: todas as migrações num banco limpo; variáveis na Vercel (Supabase, Last.fm, chave de serviço, segredo do cron, sem SYNC_HISTORY_WEEKS); retorno do Last.fm e redirecionamentos do Auth no domínio novo; e-mails do Auth; cron da rotina; RLS e advisors do Supabase; nenhum dado ou script de teste sobrando. (4) Conta real do Gabriel: conectar o Last.fm, criar um grupo e conferir o histórico desde 03/01/2025 no navegador. (5) Registrar em passagem.md o que é produção e o que é teste, como migrar dali para frente e o que ficou pendente (ex.: revisão jurídica). Commit e enviar.
