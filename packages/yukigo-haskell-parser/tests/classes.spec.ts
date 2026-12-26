import { YukigoHaskellParser } from "../src/index.js";
import { assert } from "chai";

const SHAPE = `data Sq = Sq Int
class Shape a where
  area :: a -> Int
`;

/** The type errors of a program, or none. */
const errorsOf = (code: string): string[] => {
  const parser = new YukigoHaskellParser();
  try {
    parser.load(code);
  } catch {
    // the errors are in parser.errors
  }
  return parser.errors;
};

describe("Type classes in the type checker", () => {
  it("accepts an instance of a user class for a user type", () => {
    assert.isEmpty(errorsOf(`${SHAPE}instance Shape Sq where\n  area (Sq s) = s * s\nf = area (Sq 2)`));
  });

  it("checks an instance method against the class signature", () => {
    const errors = errorsOf(`${SHAPE}instance Shape Sq where\n  area (Sq s) = "big"`);
    assert.isTrue(errors.some((e) => e.includes("Cannot unify")), errors.join("\n"));
  });

  it("rejects a method used at a type with no instance", () => {
    const errors = errorsOf(`${SHAPE}instance Shape Sq where\n  area (Sq s) = s\nf = area 3`);
    assert.isTrue(errors.some((e) => e.includes("is not an instance of 'Shape'")), errors.join("\n"));
  });

  it("requires the superclass's instance", () => {
    const code = `data C = Red\nclass Eq a => Named a where\n  name :: a -> String\ninstance Named C where\n  name _ = "red"`;
    assert.include(errorsOf(code), "Instance 'Named C' needs an instance 'Eq C'");
  });

  it("takes a derived class as an instance", () => {
    assert.isEmpty(errorsOf(`data C = Red | Blue deriving (Eq, Ord)\nf = Red == Blue || Red < Blue`));
  });

  it("rejects == on a type without Eq", () => {
    const errors = errorsOf(`data C = Red\nf = Red == Red`);
    assert.isTrue(errors.some((e) => e.includes("is not an instance of 'Eq'")), errors.join("\n"));
  });

  it("parses instance contexts, operators defined infix and prefix, and class defaults", () => {
    const code = `data T a = L | N a
data V = V Int
instance Show a => Show (T a) where
  show L = "L"
  show (N x) = "N " ++ show x
instance Eq V where
  V a == V b = a == b
data W = W Int
instance Eq W where
  (==) (W a) (W b) = a == b
class Sized a where
  size :: a -> Int
  big :: a -> Bool
  big x = size x > 10`;
    assert.isEmpty(errorsOf(code));
  });

  it("rewrites a method dispatched by its result to the instance its type picks", () => {
    const parser = new YukigoHaskellParser();
    const program = parser.load(`f :: [Int]\nf = mempty\ng = read "3" :: Int`);
    const json = JSON.stringify(program.map((node) => node.toJSON()));
    assert.include(json, "mempty@List");
    assert.include(json, "read@YuNumber");
  });

  it("reports a use whose instance no type picks as ambiguous", () => {
    const errors = errorsOf(`f :: Monoid a => [a] -> a\nf xs = foldr mappend mempty xs`);
    assert.isTrue(errors.some((e) => e.startsWith("Ambiguous type of 'mempty'")), errors.join("\n"));
  });
});
