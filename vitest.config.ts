import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      swr: fileURLToPath(new URL("./lib/vendor/swr.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.tsx"],
    env: { NEXT_PUBLIC_API_BASE_URL: "http://localhost:5050" },
  },
});
