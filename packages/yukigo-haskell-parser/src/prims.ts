/** The prims the prelude declares and the Haskell natives implement. */
export const PRIMS = ["primShow", "primShowChar", "primShowString", "primShowList", "primOrd", "primChr", "primEq", "primConName", "primFields", "primNeedsParens", "primReadNumber", "primQuot", "primRem", "primDiv", "primMod", "primTruncate", "primFloor"];

/** The prims that take more than one argument. */
export const PRIM_ARITY: Readonly<Partial<Record<string, number>>> = { primEq: 2, primQuot: 2, primRem: 2, primDiv: 2, primMod: 2 };
