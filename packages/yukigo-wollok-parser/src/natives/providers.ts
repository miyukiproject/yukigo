import { StepCommand, YuBoolean, YuString } from "yukigo";
import { buildWollokNativeProviders } from "./bridge.js";
import { upstreamNatives } from "./upstream.js";
import { CorePrimitiveExtensions } from "./primitiveExtensions.js";

/** The natives of Wollok's stdlib and of yukigo's values as Wollok sees them. */
export const providers: Map<string, any> = buildWollokNativeProviders(upstreamNatives);
for (const [key, impl] of Object.entries(CorePrimitiveExtensions)) {
  providers.set(key, impl);
}

providers.set(
  "YuNumber.printString",
  (rec) => new StepCommand(new YuString(String(rec.value))),
);
providers.set(
  "YuString.printString",
  (rec) => new StepCommand(new YuString(rec.value)),
);
providers.set(
  "YuBoolean.printString",
  (rec) => new StepCommand(new YuString(String(rec.value))),
);
providers.set(
  "YuArray.printString",
  (arr) => new StepCommand(new YuString(arr.toString())),
);
providers.set(
  "YuNumber.equals",
  (rec, args) =>
    new StepCommand(new YuBoolean(rec.value === (args[0] as any).value)),
);
providers.set(
  "YuString.contains",
  (rec, args) =>
    new StepCommand(new YuBoolean(rec.value.includes((args[0] as any).value))),
);

