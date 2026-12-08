/**
 * Roda no <head>, antes da página aparecer: quem tem sessão salva e abre a landing
 * vai direto ao Dashboard, sem esperar a leitura do banco.
 * O tema claro "Névoa" saiu em 08/12/2026; a chave antiga dele é apagada aqui.
 */
export const THEME_BOOT = `try{localStorage.removeItem("univer25-tema")}catch(e){}try{if(location.pathname==="/"&&Object.keys(localStorage).some(function(k){return /^sb-.+-auth-token$/.test(k)}))location.replace("/dashboard")}catch(e){}`;
