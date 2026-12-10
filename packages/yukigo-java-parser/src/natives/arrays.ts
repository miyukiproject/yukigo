/**
 * Arrays are the core's `YuArray`, changed in place: the core has no API to
 * change a list, so these natives write its items, as Wollok's do.
 */
import { type ExecutionCommand, type NativeExtension, type RuntimeContext, YuArray, type YuValue } from "yukigo";
import { javaThrow, type Natives, number, numberOf, step } from "./support.js";

const create = (sizes: number[], initial: YuValue): YuArray => {
  const [size, ...rest] = sizes;
  const items = Array.from({ length: size }, () => (rest.length === 0 ? initial : create(rest, initial)));
  return new YuArray(items);
};

/** A native on an array argument: null throws `NullPointerException`, a bad index the out of bounds one. */
const onArray = (body: (array: YuArray, index: number, args: YuValue[]) => ExecutionCommand): NativeExtension =>
  (_self, [array, index, ...args], ctx) => {
    if (!(array instanceof YuArray)) {
      return javaThrow(ctx, "NullPointerException", "Cannot load from array because it is null");
    }
    return checked(array, numberOf(index), ctx, () => body(array, numberOf(index), args));
  };

const checked = (array: YuArray, index: number, ctx: RuntimeContext, body: () => ExecutionCommand): ExecutionCommand =>
  index < 0 || index >= array.items.length
    ? javaThrow(ctx, "ArrayIndexOutOfBoundsException", `Index ${index} out of bounds for length ${array.items.length}`)
    : body();

export const arrayIntrinsics: Natives = {
  "#newArray": (_self, [sizes, initial], ctx) => {
    const lengths = sizes instanceof YuArray ? sizes.items.map(numberOf) : [];
    return lengths.some((n) => n < 0)
      ? javaThrow(ctx, "NegativeArraySizeException", String(lengths.find((n) => n < 0)))
      : step(create(lengths, initial));
  },
  "#aget": onArray((array, index) => step(array.items[index])),
  "#aset": onArray((array, index, [value]) => {
    array.items[index] = value;
    return step(value);
  }),
  "#alen": (_self, [array], ctx) =>
    array instanceof YuArray ? number(array.items.length) : javaThrow(ctx, "NullPointerException", "Cannot read the array length because it is null"),
};
