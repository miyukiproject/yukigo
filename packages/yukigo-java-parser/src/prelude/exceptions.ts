/** `Throwable` and the exceptions the subset and its natives throw. */
const hierarchy: Array<[string, string]> = [
  ["Exception", "Throwable"],
  ["Error", "Throwable"],
  ["RuntimeException", "Exception"],
  ["IllegalArgumentException", "RuntimeException"],
  ["IllegalStateException", "RuntimeException"],
  ["ArithmeticException", "RuntimeException"],
  ["NullPointerException", "RuntimeException"],
  ["ClassCastException", "RuntimeException"],
  ["UnsupportedOperationException", "RuntimeException"],
  ["NegativeArraySizeException", "RuntimeException"],
  ["IndexOutOfBoundsException", "RuntimeException"],
  ["ArrayIndexOutOfBoundsException", "IndexOutOfBoundsException"],
  ["StringIndexOutOfBoundsException", "IndexOutOfBoundsException"],
  ["NumberFormatException", "IllegalArgumentException"],
  ["NoSuchElementException", "RuntimeException"],
  ["AssertionError", "Error"],
  ["AbstractMethodError", "Error"],
  ["VirtualMachineError", "Error"],
  ["StackOverflowError", "VirtualMachineError"],
];

const exceptionClass = ([name, parent]: [string, string]): string => `
public class ${name} extends ${parent} {
  public ${name}() { super(); }
  public ${name}(String message) { super(message); }
  public ${name}(String message, Throwable cause) { super(message, cause); }
}`;

export const exceptionsSource = `
public class Throwable {
  private String message;
  private Throwable cause;
  public Throwable() {}
  public Throwable(String message) { this.message = message; }
  public Throwable(String message, Throwable cause) { this.message = message; this.cause = cause; }
  public String getMessage() { return message; }
  public Throwable getCause() { return cause; }
  public native String toString();
  public void printStackTrace() { System.out.println(toString()); }
}
${hierarchy.map(exceptionClass).join("\n")}
`;
