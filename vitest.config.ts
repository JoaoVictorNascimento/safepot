import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    exclude: ["src/**/*.type.test.ts"],
    typecheck: {
      enabled: true,
      include: ["src/**/*.type.test.ts"],
    },
  },
});
