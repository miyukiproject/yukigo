/**
 * The toy language as a `LanguageDefinition`. Fixtures can give it a prelude
 * and turn on its error mapping, to check how the core assembles a language.
 */
import {
  type LanguageDefinition,
  type NativeExtension,
  isRuntimeObject,
  StepCommand,
  YuNil,
  YuNumber,
  YuString,
} from "yukigo";
import { ToyParser } from "./translator.js";

/** Natives the toy's conformance fixtures declare with `native-fun` and `native-method`. */
const NATIVES: ReadonlyMap<string, NativeExtension> = new Map<string, NativeExtension>([
  ["double", (_self, args) => new StepCommand(new YuNumber(Number(args[0].toJSON()) * 2))],
  [
    "Box.peek",
    (self) =>
      new StepCommand(
        isRuntimeObject(self) ? (self.fields.get("content") ?? YuNil.getInstance()) : YuNil.getInstance(),
      ),
  ],
]);

export interface ToyOptions {
  prelude?: string;
  mapErrors?: boolean;
}

export function toyLanguage({ prelude = "", mapErrors = false }: ToyOptions = {}): LanguageDefinition {
  const parser = new ToyParser();
  return {
    contract: 1,
    name: "toy",
    syntax: {
      parse: (code) => parser.parse(code),
      parseExpression: (code) => parser.parseExpression(code),
    },
    prelude: { ast: parser.parse(prelude), natives: NATIVES },
    semantics: { evaluation: "strict", mutability: true },
    ...(mapErrors && {
      errors: { toLanguageValue: (error) => new YuString(`toy error: ${error.context}`) },
    }),
  };
}
