// Permite importar os arquivos .ts de src/domain sem extensão (como o app faz).
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !/\.[cm]?[jt]s$/.test(specifier)) {
      try { return next(specifier + ".ts", context); } catch { /* segue */ }
    }
    return next(specifier, context);
  },
});
