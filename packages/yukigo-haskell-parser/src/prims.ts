/** The prims the prelude declares and the Haskell natives implement. */
export const PRIMS = ["primShow", "primShowChar", "primShowString", "primShowList", "primOrd", "primChr", "primEq", "primConName", "primFields", "primNeedsParens", "primReadNumber"];

/** The prims that take more than one argument. */
export const PRIM_ARITY: Readonly<Partial<Record<string, number>>> = { primEq: 2 };
