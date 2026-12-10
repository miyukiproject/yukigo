/** `StringBuilder`, in Java: `append` takes the text `String.valueOf` gives (see `lowering/library.ts`). */
export const textSource = `
public final class StringBuilder implements CharSequence {
  private String value = "";
  public StringBuilder() {}
  public StringBuilder(String initial) { value = initial; }
  public StringBuilder append(String text) { value = value + text; return this; }
  public StringBuilder insert(int offset, String text) { value = value.substring(0, offset) + text + value.substring(offset); return this; }
  public native StringBuilder reverse();
  public int length() { return value.length(); }
  public char charAt(int index) { return value.charAt(index); }
  public boolean isEmpty() { return value.isEmpty(); }
  public String toString() { return value; }
}
`;
