/**
 * Feed, comentários e reações (regras › Social da Fase 3). O banco confere tudo;
 * aqui ficam as mesmas regras para a tela avisar antes de enviar.
 */

export type TextError = "empty" | "too-long";

/** Texto vazio (só espaços) ou acima do limite. */
export function validateText(body: string, max: number): TextError | null {
  const t = body.trim();
  if (!t) return "empty";
  if (t.length > max) return "too-long";
  return null;
}

export type SpotifyKind = "track" | "album" | "artist" | "playlist";

/**
 * Link do Spotify aceito: só https://open.spotify.com (faixa, álbum, artista,
 * playlist), com ou sem "intl-xx/" e parâmetros. Devolve o link limpo.
 */
export function parseSpotifyUrl(raw: string): { kind: SpotifyKind; id: string; url: string } | null {
  const m = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(track|album|artist|playlist)\/([A-Za-z0-9]{10,40})(?:[?#].*)?$/.exec(raw.trim());
  if (!m) return null;
  const kind = m[1] as SpotifyKind;
  return { kind, id: m[2], url: `https://open.spotify.com/${kind}/${m[2]}` };
}

/** Pedaços do texto com as @menções separadas (para destacar na tela). */
export function splitMentions(body: string): { text: string; handle?: string }[] {
  const out: { text: string; handle?: string }[] = [];
  const re = /@([a-zA-Z0-9._]{3,20})/g;
  let last = 0;
  for (let m = re.exec(body); m; m = re.exec(body)) {
    if (m.index > last) out.push({ text: body.slice(last, m.index) });
    out.push({ text: m[0], handle: m[1].toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < body.length) out.push({ text: body.slice(last) });
  return out;
}

/** Quem edita: só o autor. Quem apaga: o autor ou o administrador do grupo. */
export function canEdit(viewerId: string, authorId: string): boolean {
  return viewerId === authorId;
}

export function canDelete(viewerId: string, authorId: string, viewerIsAdmin: boolean): boolean {
  return viewerId === authorId || viewerIsAdmin;
}

export interface ReactionCount {
  emoji: string;
  count: number;
  mine: boolean;
}

/** Aplica um clique na reação na hora (antes do banco responder). */
export function toggleReaction(list: ReactionCount[], emoji: string, order: string[]): ReactionCount[] {
  const found = list.find((r) => r.emoji === emoji);
  let next: ReactionCount[];
  if (!found) next = [...list, { emoji, count: 1, mine: true }];
  else if (found.mine) next = list.map((r) => (r.emoji === emoji ? { ...r, count: r.count - 1, mine: false } : r)).filter((r) => r.count > 0);
  else next = list.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1, mine: true } : r));
  return next.sort((a, b) => order.indexOf(a.emoji) - order.indexOf(b.emoji));
}
