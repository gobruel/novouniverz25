/** Link de convite: /convite/CODIGO no endereço atual. */
export function inviteLink(code: string) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/convite/${code}`;
}
