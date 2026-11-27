# Teste do Last.fm (Parte C)

Teste pequeno, separado do app. Não faz parte do build nem das telas.
Resultado e conclusões: [relatorio.md](relatorio.md).

## Preparar

1. A chave fica no `.env` da raiz (`LASTFM_API_KEY` e `LASTFM_SHARED_SECRET`; modelo em `.env.example`). O `.env` não vai para o Git.
2. Copie `perfis.example.json` para `perfis.local.json` e preencha com três perfis públicos, um privado e um nome que não existe. O `perfis.local.json` também fica fora do Git.

## Rodar (na raiz do projeto, Node 24 ou mais novo)

```
node --no-warnings --import ./lastfm-teste/lib/ts-resolve.mjs lastfm-teste/teste.mjs
node --no-warnings --import ./lastfm-teste/lib/ts-resolve.mjs lastfm-teste/checagens-extras.mjs
```

Os resultados vão para `lastfm-teste/saida/` (fora do Git, porque têm dados de pessoas reais). Os perfis aparecem como "Perfil A/B/C". Scrobbles brutos não são gravados, só contagens e rankings.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `teste.mjs` | Duas semanas fechadas por perfil: scrobbles na janela exata, ranking pelo motor do app (`src/domain`), MBID, imagens, nomes, virada de sexta, comparação com o chart semanal do Last.fm, semanas antigas, perfil privado e inexistente, autorização assinada e rajadas de requisições |
| `checagens-extras.mjs` | MBID do artista com e sem `extended`, o que os charts prontos trazem, limite da janela no chart pronto, perfil privado no chart pronto, álbuns divididos |
| `explorar.mjs` | Lista amigos de um perfil público e mostra quais são públicos (com scrobbles recentes) e quais são privados, para montar o `perfis.local.json` |
| `mbid-colisoes.mjs` | Procura MBIDs que aparecem com nomes diferentes (MBID errado juntaria itens distintos) |
| `lib/lastfm.mjs` | Cliente mínimo da API (lê o `.env`, assina pedidos, conta requisições e erros) |
| `lib/ts-resolve.mjs` | Deixa o Node importar os `.ts` de `src/domain` sem extensão |
