// Generates src/generated/stdlib.ts from the Wollok stdlib sources shipped by
// wollok-ts (dist/wre/wollok/*.wlk), so the parser does not keep its own copy.
//
// The sources are embedded as string constants: the bundled builds
// (dist/bundle.js, dist/bundle.iife.js) must work without filesystem access.
//
// PATCHES lists the edits yukigo still needs to run the stdlib. Each one must
// match exactly once; if wollok-ts changes the patched code, generation fails
// instead of silently producing a different prelude.

import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const wollokTsRoot = dirname(require.resolve("wollok-ts/package.json"));
const wollokTsPkg = JSON.parse(
  readFileSync(join(wollokTsRoot, "package.json"), "utf8"),
);
const wreDir = join(wollokTsRoot, "dist", "wre", "wollok");

const outFile = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "generated",
  "stdlib.ts",
);

/** Modules loaded into the prelude, in order. */
const MODULES = ["lang", "lib"];

const PATCHES = [
  {
    module: "lang",
    reason:
      "Object.toString calls the kindName native, which the native bridge cannot " +
      "answer correctly yet; fall back to yukigo's default toString.",
    find: "  method toString() {\n    return self.kindName()\n  }\n",
    replace: "  // method toString() {\n  //  return self.kindName()\n  // }\n",
  },
  {
    module: "lang",
    reason:
      "yukigo cannot read sibling properties while initializing a property, " +
      "so daysOfWeek would be nil.",
    find: "  const property daysOfWeek = [monday, tuesday, wednesday, thursday, friday, saturday, sunday]\n",
    replace:
      '  const property daysOfWeek = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]\n',
  },
  {
    module: "lang",
    reason:
      "Comparison operators are not sent as messages to objects; yukigo compares " +
      "them through compare(), which Date implements as a native.",
    find: "class Date {\n",
    replace: "class Date {\n  method compare(aDate) native\n",
  },
  {
    module: "lib",
    reason: "yukigo does not resolve fully qualified references.",
    find: "class OtherValueExpectedException inherits wollok.lang.Exception {}",
    replace: "class OtherValueExpectedException inherits Exception {}",
  },
];

const sources = Object.fromEntries(
  MODULES.map((name) => [
    name,
    readFileSync(join(wreDir, `${name}.wlk`), "utf8"),
  ]),
);

for (const patch of PATCHES) {
  const source = sources[patch.module];
  const matches = source.split(patch.find).length - 1;
  if (matches !== 1) {
    throw new Error(
      `[generate-stdlib] Patch for ${patch.module}.wlk expected 1 match, found ${matches} ` +
        `(wollok-ts ${wollokTsPkg.version}).\nReason: ${patch.reason}\n` +
        `Looking for:\n${patch.find}`,
    );
  }
  sources[patch.module] = source.replace(patch.find, () => patch.replace);
}

const header = [
  "// GENERATED FILE - DO NOT EDIT.",
  "// Produced by scripts/generate-stdlib.mjs from",
  `// wollok-ts ${wollokTsPkg.version} (Wollok ${wollokTsPkg.wollokVersion ?? "?"}).`,
  "",
].join("\n");

const body = MODULES.map(
  (name) => `export const ${name}: string = ${JSON.stringify(sources[name])};`,
).join("\n\n");

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${header}\n${body}\n`);
console.log(
  `[generate-stdlib] Wrote ${MODULES.join(", ")} from wollok-ts ${wollokTsPkg.version} with ${PATCHES.length} patches.`,
);
