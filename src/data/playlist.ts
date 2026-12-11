/** Textos da playlist do grupo no Spotify (decidido em 08/12/2026). */
export const PLAYLIST_TEXT = {
  button: "Abrir playlist no Spotify",
  loading: "Atualizando a playlist…",
  /** Semana antiga: a playlist do grupo é sempre a da semana mais recente. [DECIDIR] rever com o site funcionando. */
  oldWeek: "Playlist já atualizada com a semana mais recente.",
  found: (found: number, total: number) => (found === total ? `${total} músicas no Spotify.` : `${found} de ${total} músicas achadas no Spotify.`),
  popupBlocked: "Abra a playlist pelo link:",
  errors: {
    "not-authenticated": "Entre na sua conta para abrir a playlist.",
    "not-member": "Só quem é do grupo abre a playlist.",
    "no-week": "Ainda não há semana fechada para a playlist.",
    "rate-limit": "O Spotify pediu uma pausa. Tente de novo em alguns segundos.",
    "too-soon": "Espere alguns segundos e tente de novo.",
    quota: "O limite do Spotify acabou por hoje. Tente amanhã.",
    network: "Sem conexão. Tente de novo.",
    default: "Não deu para abrir a playlist agora. Tente de novo mais tarde.",
  } as Record<string, string>,
} as const;
