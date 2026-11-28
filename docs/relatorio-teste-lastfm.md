# Relatório — teste pequeno com o Last.fm (Parte C)

Data: 27/11/2026. Teste feito fora do app, com scripts temporários (removidos em 28/11/2026, depois da integração real). Nenhuma tela foi alterada.

**O que foi testado:** 3 perfis públicos (aqui chamados de A, B e C), um perfil privado e um perfil que não existe. Período: as duas últimas semanas fechadas do chart, 13/11 a 19/11 e 20/11 a 26/11 (sexta 00h a quinta 23h59, Brasília). Os perfis têm entre 112 mil e 291 mil scrobbles, desde 2002, 2006 e 2007. Cerca de 290 requisições por rodada completa.

Os scrobbles foram transformados em ranking pelo próprio motor do app (`item-identity.ts` e `weekly-ranking.ts`), sem guardar os scrobbles. Números completos em `lastfm-teste/saida/` (fora do Git, porque têm dados de pessoas reais).

## Resumo

**A coleta é viável.** O Last.fm entrega o histórico na janela exata da semana do UNIVER25, inclusive semanas de 15 anos atrás, e o ranking que o motor monta bate com o do próprio Last.fm. Um usuário comum custa 1 a 3 requisições por semana.

Apareceram quatro pontos que pedem decisão (registrados como `[DECIDIR]` em `regras-do-univer25.md`) e um aviso importante nos termos de uso.

## Resultados, item por item

| O que a Parte C pede | Resultado |
|---|---|
| Disponibilidade do histórico | Disponível desde o cadastro de cada perfil. O total de scrobbles informado bate com o que foi baixado. |
| Perfis privados | O histórico de scrobbles devolve um erro claro (código 17). **Cuidado:** os charts semanais prontos do mesmo perfil devolvem uma lista **vazia, sem erro**, que parece "não ouviu nada". Perfil inexistente: erro 6 em tudo. |
| Limite real de requisições | Rajadas curtas de até 55 por segundo não deram erro. Os termos **não dizem um número**: o Last.fm decide e pode bloquear (erro 29). Recomendação: fila com ritmo baixo e constante. |
| Diferenças de nomes | Raras entre grafias da mesma música ("Mr. Bassie" e "Mr Bassie", unidas pela normalização). O problema maior são **artistas combinados** ("Nubiyan Twist featuring Eniola", "Aesop Rock X Blockhead"), que viram outro artista e, quando o álbum não tem MBID, dividem o álbum. |
| Frequência do MBID | Por scrobble: música 51–70%, artista 57–97%, álbum 32–66%. Ou seja, **o nome continua sendo essencial**. Quando vem, é confiável: nenhum MBID de música ou artista apareceu com dois nomes diferentes (`mbid-colisoes.mjs`). Detalhe técnico: pedir os dados no formato "estendido" apaga o MBID do artista. |
| Imagens ausentes | Capa de música e álbum: 86–100% ok, o resto é a estrela cinza do Last.fm. **Artistas: 0% de imagem**, o Last.fm não fornece mais. |
| Semanas antigas | Funcionam: semanas de 1, 5 e 15 anos atrás vieram completas. Semanas sem scrobble voltam vazias (perfil inativo na época). |
| Janela exata sexta 00h → quinta 23h59 | **Sim, é possível.** Tanto o histórico quanto os charts prontos aceitam a janela exata. O ranking contado pelo motor bateu com o chart do Last.fm em 128 de 129 posições comparadas (a diferença: o Last.fm somou num artista plays que vieram como "Aesop Rock X Blockhead"). |
| Virada de sexta à meia-noite | Os scrobbles de cada semana bateram 100% com a semana que o motor calcula. Medido: o início da janela entra e o fim não. A janela certa é "de sexta 00h até a próxima sexta 00h, sem incluir". |
| Fluxo de autorização | A chave e o segredo funcionam (o Last.fm aceitou um pedido assinado). O fluxo completo, com uma pessoa clicando em "autorizar", **não foi testado**: precisa da rota de retorno do app (Fase 2). |

## Riscos

1. **Termos de uso (decidido em 27/11: sem fins comerciais).** Os termos da API dizem que o uso é só para fins não comerciais; uso comercial pede um contrato com o Last.fm. Também exigem dar crédito ao Last.fm. Se o UNIVER25 tiver anúncio, assinatura ou qualquer receita, isso precisa ser resolvido antes do lançamento.
2. **Empate no fim do top 25 de músicas (decidido em 27/11: o empate não muda posição nem pontos; desempate por plays e depois alfabético, como no grupo).** Quem ouve pouco tem muitas músicas com 1 ou 2 plays. Em todas as semanas testadas, 22 ou 23 das 25 músicas estavam empatadas em plays, e a ordem alfabética decidiu quem entrou no top 25 e quem ganhou mais pontos. Músicas com nome começando por "A" levam vantagem.
3. **Perfil privado parece "semana vazia".** Se a coleta usar os charts prontos sem checar o perfil antes, um perfil privado contaria como "não ouviu nada", sem aviso. Contornável: checar o histórico primeiro.
4. **Artistas combinados.** "Artista A & Artista B" é outro artista, o que tira pontos do artista principal. Nos álbuns, o MBID do álbum junta as faixas (um álbum com 12 combinações diferentes virou um item só no motor); a divisão sobra só para álbuns sem MBID.
5. **Scrobbles atrasados (não medido).** O Last.fm aceita scrobbles enviados depois, com data no passado (por exemplo, de um celular que estava sem internet). Pela regra, o que chega depois do fechamento não entra. Não deu para medir com que frequência isso acontece.
6. **Limite sem número.** Como o Last.fm não publica o limite, ele pode mudar ou bloquear sem aviso. A fila precisa tratar o erro 29 com espera crescente (já previsto em Sincronização).
7. **Imagens de artista.** Toda imagem de artista vai cair no fallback até a Fase 2 trazer outra fonte.

## Recomendação

Seguir com a coleta pelo **histórico de scrobbles na janela exata** (sexta 00h até a próxima sexta 00h), contando os plays no próprio motor, como no teste. Motivos: passa pelas regras de identidade (MBID e grafias), traz as capas, avisa quando o perfil é privado e custa pouco (1 a 3 requisições por semana para um usuário comum; o histórico inteiro de um perfil grande, cerca de 1.500 requisições, uma vez só).

Os charts semanais prontos do Last.fm servem como **conferência** ou plano B (3 requisições por semana, qualquer que seja o volume), mas trazem menos MBIDs, nenhuma capa de álbum, e somam alguns artistas de um jeito diferente.

Antes da Fase 2, decidir: os artistas combinados e o ritmo da fila. Não há motivo para a janela de 24 ou 48h: a semana exata funciona.

## Como repetir o teste

Os scripts do teste foram removidos; a integração real está em `src/server/lastfm/`.
