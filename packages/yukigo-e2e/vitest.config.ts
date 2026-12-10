import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.spec.ts"],
    reporters: ["default"],
    server: {
      deps: {
        external: [
          /[\\/]packages[\\/]yukigo-ast[\\/]/,
          /[\\/]packages[\\/]yukigo(-haskell-parser|-prolog-parser|-wollok-parser|-mini-parser|-java-parser)[\\/]/,
          /[\\/]packages[\\/]yukigo[\\/]dist[\\/]/,
          /[\\/]node_modules[\\/](yukigo|yukigo-ast|yukigo-haskell-parser|yukigo-prolog-parser|yukigo-wollok-parser|yukigo-java-parser)[\\/]/,
        ],
      },
    },
  },
});
