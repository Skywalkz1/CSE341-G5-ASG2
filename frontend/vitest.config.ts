import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: false,
    css: true,
    env: { VITE_USE_MOCK_API: "true" },
  },
});
