import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Marcador do Next: nos testes o código do servidor roda fora do React.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: { include: ["src/**/*.test.ts", "supabase/tests/**/*.test.ts"], testTimeout: 30000, hookTimeout: 60000, environment: "node" },
});
