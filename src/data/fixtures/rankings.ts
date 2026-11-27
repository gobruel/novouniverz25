import type { Category, UserWeeklyRanking } from "@/domain/types";

/**
 * Rankings individuais por semana (o que o sistema guarda a partir do Last.fm):
 * até 25 posições por categoria, já com o item resolvido para o ID interno.
 * O que ficou fora do top 25 não existe aqui.
 *
 * Casos cobertos (prioridades.md › Fixture inicial recomendada):
 * - Gabriel tem o top 25 de artistas completo em 16/10. Ele também ouviu Tems
 *   naquela semana, mas ela ficou em 26º: não foi guardada e não conta.
 * - Solange não ouviu nada na semana de 23/10 (semana vazia).
 * - Theo tem menos histórico: só a partir de 30/10. Ele entrou no Univerzais
 *   depois do início e só conta a partir de 06/11. A semana de 13/11 dele
 *   falhou: ele não conta naquela semana (0 pontos, sem aviso).
 * - Theo escrobblou "COWBOY CARTER"; o alias uniu ao álbum "Cowboy Carter".
 * - Rafa saiu do Univerzais em 08/11; os rankings dele continuam existindo.
 * - A conta removida só tem rankings das duas primeiras semanas.
 * - Lia não conectou o Last.fm e não tem rankings.
 */

type Row = [itemId: string, plays: number];

/** Busca que falhou até o prazo de 48h: o membro fecha a semana sem dados (0 pontos). */
export interface SyncFailure {
  userId: string;
  weekId: string;
  failure: "temporary" | "permanent";
}

/** Linhas na ordem das posições; plays iguais dividem a posição (regras › Empate no ranking individual). */
function rank(userId: string, weekId: string, category: Category, rows: Row[]): UserWeeklyRanking {
  let position = 0;
  const entries = rows.map(([itemId, plays], i) => {
    if (i === 0 || rows[i - 1][1] !== plays) position = i + 1;
    return { itemId, position, plays };
  });
  return { userId, weekId, category, entries };
}

const W1 = "w-2026-10-16";
const W2 = "w-2026-10-23";
const W3 = "w-2026-10-30";
const W4 = "w-2026-11-06";
const W5 = "w-2026-11-13";

export const userWeeklyRankings: UserWeeklyRanking[] = [
  // ---------- Gabriel ----------
  rank("u-gabriel", W1, "artist", [
    ["a-madonna", 62], ["a-charli", 48], ["a-sabrina", 40], ["a-chappell", 33], ["a-gaga", 30],
    ["a-ariana", 27], ["a-beyonce", 24], ["a-kylie", 21], ["a-robyn", 19], ["a-slayyyter", 17],
    ["a-dualipa", 15], ["a-pabllo", 14], ["a-anitta", 12], ["a-lesserafim", 11], ["a-rosalia", 10],
    ["a-glee", 9], ["a-kaya", 8], ["a-utada", 7], ["a-marina", 6], ["a-ludmilla", 5],
    ["a-newjeans", 5], ["a-fka", 4], ["a-bjork", 3], ["a-caetano", 2], ["a-gal", 2],
    // 26º: Tems (1 play) — fora do top 25, não guardado.
  ]),
  rank("u-gabriel", W2, "artist", [
    ["a-charli", 55], ["a-madonna", 50], ["a-gaga", 38], ["a-sabrina", 30], ["a-chappell", 28],
    ["a-ariana", 20], ["a-kylie", 15], ["a-robyn", 12], ["a-beyonce", 10], ["a-glee", 8],
  ]),
  rank("u-gabriel", W3, "artist", [
    ["a-madonna", 70], ["a-gaga", 44], ["a-charli", 35], ["a-chappell", 25], ["a-sabrina", 22],
    ["a-dualipa", 18], ["a-kylie", 12], ["a-slayyyter", 9], ["a-lesserafim", 6],
  ]),
  rank("u-gabriel", W4, "artist", [
    ["a-madonna", 66], ["a-charli", 40], ["a-gaga", 39], ["a-sabrina", 26], ["a-ariana", 22],
    ["a-beyonce", 15], ["a-robyn", 11], ["a-pabllo", 8],
  ]),
  rank("u-gabriel", W5, "artist", [
    ["a-madonna", 58], ["a-gaga", 41], ["a-sabrina", 32], ["a-charli", 30], ["a-chappell", 27],
    ["a-kylie", 18], ["a-ariana", 14], ["a-rosalia", 9], ["a-anitta", 7],
  ]),
  rank("u-gabriel", W1, "track", [
    ["t-bring", 30], ["t-360", 25], ["t-espresso", 20], ["t-pink-pony", 18], ["t-abracadabra", 15],
    ["t-vogue", 12], ["t-padam", 10], ["t-360-remix", 8], ["t-longa", 5],
  ]),
  rank("u-gabriel", W2, "track", [
    ["t-360", 28], ["t-bring", 26], ["t-abracadabra", 22], ["t-espresso", 15], ["t-360-remix", 12],
    ["t-dancing-own", 9],
  ]),
  rank("u-gabriel", W3, "track", [
    ["t-bring", 35], ["t-abracadabra", 28], ["t-pink-pony", 18], ["t-houdini", 12], ["t-vogue", 10], ["t-360", 8],
  ]),
  rank("u-gabriel", W4, "track", [
    ["t-bring", 33], ["t-abracadabra", 25], ["t-360", 20], ["t-espresso", 16], ["t-yes-and", 12], ["t-longa", 6],
  ]),
  rank("u-gabriel", W5, "track", [
    ["t-abracadabra", 30], ["t-bring", 28], ["t-espresso", 22], ["t-pink-pony", 19], ["t-padam", 14], ["t-vogue", 9],
  ]),
  rank("u-gabriel", W1, "album", [
    ["al-confessions-2", 40], ["al-brat", 35], ["al-short-n-sweet", 25], ["al-midwest", 20], ["al-mayhem", 18],
    ["al-eternal-sunshine", 12], ["al-batida", 8],
  ]),
  rank("u-gabriel", W2, "album", [
    ["al-brat", 45], ["al-confessions-2", 38], ["al-mayhem", 30], ["al-short-n-sweet", 20], ["al-midwest", 15],
  ]),
  rank("u-gabriel", W3, "album", [
    ["al-confessions-2", 50], ["al-mayhem", 40], ["al-brat", 25], ["al-midwest", 18], ["al-radical", 12],
  ]),
  rank("u-gabriel", W4, "album", [
    ["al-confessions-2", 48], ["al-mayhem", 35], ["al-brat", 28], ["al-short-n-sweet", 20], ["al-eternal-sunshine", 14],
  ]),
  rank("u-gabriel", W5, "album", [
    ["al-mayhem", 42], ["al-confessions-2", 40], ["al-short-n-sweet", 30], ["al-midwest", 22], ["al-brat", 18],
  ]),

  // ---------- Solange ----------
  rank("u-solange", W1, "artist", [
    ["a-caetano", 45], ["a-gal", 40], ["a-beyonce", 33], ["a-marina", 28], ["a-anitta", 22],
    ["a-ludmilla", 18], ["a-tems", 15], ["a-pabllo", 12], ["a-rosalia", 10], ["a-madonna", 6],
  ]),
  // Semana vazia: nenhum play registrado.
  rank("u-solange", W2, "artist", []),
  rank("u-solange", W2, "track", []),
  rank("u-solange", W2, "album", []),
  rank("u-solange", W3, "artist", [
    ["a-gal", 50], ["a-caetano", 38], ["a-beyonce", 30], ["a-marina", 25], ["a-tems", 20],
    ["a-rosalia", 17], ["a-madonna", 14], ["a-ludmilla", 9],
  ]),
  rank("u-solange", W4, "artist", [
    ["a-beyonce", 52], ["a-caetano", 41], ["a-gal", 33], ["a-madonna", 28], ["a-tems", 20],
    ["a-marina", 18], ["a-anitta", 12], ["a-rosalia", 10],
  ]),
  rank("u-solange", W5, "artist", [
    ["a-madonna", 47], ["a-beyonce", 40], ["a-caetano", 35], ["a-gal", 30], ["a-marina", 22],
    ["a-tems", 18], ["a-utada", 12], ["a-fka", 8],
  ]),
  rank("u-solange", W1, "track", [["t-sozinho", 25], ["t-texas-holdem", 20], ["t-envolver", 15], ["t-vogue", 6]]),
  rank("u-solange", W3, "track", [["t-sozinho", 28], ["t-texas-holdem", 22], ["t-vogue", 10]]),
  rank("u-solange", W4, "track", [["t-texas-holdem", 30], ["t-sozinho", 24], ["t-bring", 12], ["t-envolver", 8]]),
  rank("u-solange", W5, "track", [["t-bring", 26], ["t-texas-holdem", 20], ["t-sozinho", 18], ["t-first-love", 10]]),
  rank("u-solange", W1, "album", [["al-cowboy-carter", 30], ["al-vicio", 25], ["al-motomami", 15], ["al-confessions", 8]]),
  rank("u-solange", W3, "album", [["al-cowboy-carter", 35], ["al-vicio", 22], ["al-homogenic", 10]]),
  rank("u-solange", W4, "album", [["al-cowboy-carter", 40], ["al-vicio", 20], ["al-confessions-2", 12]]),
  rank("u-solange", W5, "album", [["al-confessions-2", 30], ["al-cowboy-carter", 28], ["al-vicio", 15]]),

  // ---------- Rafa (saiu do Univerzais em 08/11) ----------
  rank("u-rafa", W1, "artist", [
    ["a-lesserafim", 60], ["a-newjeans", 52], ["a-iu", 40], ["a-utada", 25], ["a-charli", 20], ["a-slayyyter", 15],
  ]),
  rank("u-rafa", W2, "artist", [
    ["a-newjeans", 48], ["a-lesserafim", 47], ["a-iu", 30], ["a-charli", 22], ["a-slayyyter", 18],
  ]),
  rank("u-rafa", W3, "artist", [
    ["a-lesserafim", 55], ["a-iu", 33], ["a-newjeans", 30], ["a-utada", 20], ["a-ariana", 12],
  ]),
  rank("u-rafa", W1, "track", [["t-antifragile", 30], ["t-supernatural", 28], ["t-first-love", 12], ["t-360", 8]]),
  rank("u-rafa", W2, "track", [["t-supernatural", 25], ["t-antifragile", 24], ["t-360", 10]]),
  rank("u-rafa", W3, "track", [["t-antifragile", 26], ["t-first-love", 14], ["t-yes-and", 6]]),
  rank("u-rafa", W1, "album", [["al-brat", 10], ["al-eternal-sunshine", 8]]),
  rank("u-rafa", W2, "album", [["al-brat", 12]]),
  rank("u-rafa", W3, "album", [["al-eternal-sunshine", 9]]),

  // ---------- Conta removida ----------
  rank("u-removido", W1, "artist", [["a-glee", 40], ["a-kaya", 30], ["a-ariana", 22], ["a-madonna", 18], ["a-chappell", 10]]),
  rank("u-removido", W2, "artist", [["a-glee", 35], ["a-ariana", 25], ["a-kaya", 20], ["a-sabrina", 12]]),
  rank("u-removido", W1, "track", [["t-longa", 20], ["t-yes-and", 15], ["t-pink-pony", 8]]),
  rank("u-removido", W2, "track", [["t-yes-and", 18], ["t-espresso", 9]]),
  rank("u-removido", W1, "album", [["al-eternal-sunshine", 20], ["al-batida", 10]]),
  rank("u-removido", W2, "album", [["al-eternal-sunshine", 15], ["al-short-n-sweet", 10]]),

  // ---------- Theo (menos histórico; 13/11 indisponível) ----------
  rank("u-theo", W3, "artist", [["a-beyonce", 80], ["a-chappell", 30], ["a-sabrina", 20]]),
  rank("u-theo", W4, "artist", [
    ["a-beyonce", 70], ["a-chappell", 35], ["a-charli", 28], ["a-kylie", 20], ["a-robyn", 15], ["a-bjork", 10],
  ]),
  rank("u-theo", W3, "track", [["t-texas-holdem", 40], ["t-pink-pony", 12]]),
  rank("u-theo", W4, "track", [["t-texas-holdem", 38], ["t-pink-pony", 15], ["t-dancing-own", 10]]),
  // Last.fm escreveu "COWBOY CARTER"; o alias resolveu para al-cowboy-carter.
  rank("u-theo", W3, "album", [["al-cowboy-carter", 60]]),
  rank("u-theo", W4, "album", [["al-cowboy-carter", 55], ["al-midwest", 12], ["al-homogenic", 8]]),

  // ---------- Amigos fora dos grupos (perfil visitado; não entram em nenhum chart de grupo) ----------
  // Lucas: muito em comum com o Gabriel em 13/11 (Match alto).
  rank("u-lucas", W4, "artist", [["a-madonna", 40], ["a-charli", 30], ["a-gaga", 22], ["a-kylie", 15]]),
  rank("u-lucas", W5, "artist", [
    ["a-madonna", 52], ["a-sabrina", 35], ["a-gaga", 30], ["a-charli", 26], ["a-kylie", 20], ["a-robyn", 12], ["a-dualipa", 9],
  ]),
  rank("u-lucas", W5, "track", [["t-bring", 22], ["t-abracadabra", 18], ["t-espresso", 15], ["t-padam", 9], ["t-360", 6]]),
  rank("u-lucas", W5, "album", [["al-confessions-2", 25], ["al-mayhem", 20], ["al-short-n-sweet", 12], ["al-brat", 8]]),
  // Luiza: pouco em comum (Match baixo), nomes em outros alfabetos.
  rank("u-luiza", W5, "artist", [["a-iu", 48], ["a-newjeans", 42], ["a-utada", 15], ["a-lesserafim", 13], ["a-madonna", 4]]),
  rank("u-luiza", W5, "track", [["t-supernatural", 30], ["t-antifragile", 20], ["t-first-love", 12], ["t-longa", 4]]),
  rank("u-luiza", W5, "album", [["al-homogenic", 10], ["al-radical", 6]]),
  // Laura: sem dados na última semana; o top 5 vem de 06/11.
  rank("u-laura", W4, "artist", [["a-chappell", 44], ["a-sabrina", 30], ["a-marina", 18], ["a-fka", 10], ["a-bjork", 6]]),
  rank("u-laura", W4, "track", [["t-pink-pony", 28], ["t-espresso", 20], ["t-dancing-own", 9]]),
  rank("u-laura", W4, "album", [["al-midwest", 30], ["al-short-n-sweet", 14]]),
];

/** Theo: a busca de 13/11 falhou e o chart fechou sem os dados dele. */
export const syncFailures: SyncFailure[] = [{ userId: "u-theo", weekId: W5, failure: "temporary" }];
