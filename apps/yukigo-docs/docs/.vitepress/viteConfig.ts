import path from "node:path";

// Linked workspace packages are not pre-bundled: Vite caches optimized deps by
// lockfile/config hash and would keep serving an old local build after a rebuild.
// Their third-party dependencies still need to be optimized explicitly because
// Vite does not crawl the imports of excluded packages.
const WORKSPACE_PACKAGES = [
  "yukigo",
  "yukigo-ast",
  "yukigo-haskell-parser",
  "yukigo-prolog-parser",
  "yukigo-wollok-parser",
];

const THEME_DIR = path.resolve(__dirname, "theme");

export const viteOptions = {
  optimizeDeps: {
    exclude: WORKSPACE_PACKAGES,
    include: [
      "moo",
      "moo-ignore",
      "moo-indentation-lexer",
      "nearley",
      "wollok-ts",
      "yaml",
    ],
  },
  resolve: {
    alias: [
      {
        // AST pages are shared, but VitePress's language switcher assumes every
        // page lives under a locale prefix. Replace its link builder with one
        // that falls back to the locale home for shared pages.
        find: /^.*\/composables\/langs$/,
        replacement: path.resolve(THEME_DIR, "composables/langs.ts"),
      },
    ],
  },
};
