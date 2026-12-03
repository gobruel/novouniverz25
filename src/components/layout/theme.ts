/** Tema da interface: escuro (padrão do Figma) ou Névoa (claro). Guardado só neste navegador. */
export type Theme = "escuro" | "nevoa";

export const THEME_KEY = "univer25-tema";

/** Roda no <head>, antes da página aparecer. */
export const THEME_BOOT = `try{if(localStorage.getItem("${THEME_KEY}")==="nevoa")document.documentElement.dataset.theme="nevoa"}catch(e){}try{if(location.pathname==="/"&&Object.keys(localStorage).some(function(k){return /^sb-.+-auth-token$/.test(k)}))location.replace("/dashboard")}catch(e){}`;
/* Também no boot: quem tem sessão salva e abre a landing vai direto ao Dashboard, sem esperar a leitura do banco. */

export function readTheme(): Theme {
  return typeof document !== "undefined" && document.documentElement.dataset.theme === "nevoa" ? "nevoa" : "escuro";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "nevoa") root.dataset.theme = "nevoa";
  else delete root.dataset.theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Sem armazenamento: vale só nesta visita.
  }
}
