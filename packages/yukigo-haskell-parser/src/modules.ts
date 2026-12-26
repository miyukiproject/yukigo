/** The modules an `import` can name, each with the prelude functions it exports. */
export const HASKELL_MODULES: ReadonlyMap<string, readonly string[]> = new Map([
  [
    "Data.List",
    ["sort", "sortBy", "insertBy", "find", "union", "unionBy", "intersect", "intersectBy",
     "nubBy", "deleteBy", "deleteFirstsBy", "intersperse", "intercalate", "genericLength"],
  ],
  [
    "Data.Char",
    ["ord", "chr", "isDigit", "isUpper", "isLower", "isAlpha", "isAlphaNum", "isSpace",
     "toUpper", "toLower", "digitToInt"],
  ],
  ["Data.Maybe", ["maybe", "fromMaybe", "isJust", "isNothing", "fromJust", "catMaybes", "mapMaybe"]],
]);
