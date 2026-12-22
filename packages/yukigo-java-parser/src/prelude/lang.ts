/** `java.lang` as far as the subset goes: `Object`, `String`, the boxes, `Math` and `Character`. */
export const langSource = `
public class Object {
  public Object() {}
  public boolean equals(Object other) { return this == other; }
  public native int hashCode();
  public native String toString();
}

public interface Comparable<T> { int compareTo(T other); }

public abstract class Enum<E> implements Comparable<E> {
  private final String name;
  private final int ordinal;
  protected Enum(String name, int ordinal) {
    this.name = name;
    this.ordinal = ordinal;
  }
  public final String name() { return name; }
  public final int ordinal() { return ordinal; }
  public String toString() { return name; }
  public final int compareTo(E other) { return ordinal - ((Enum<E>) other).ordinal; }
  public final boolean equals(Object other) { return this == other; }
}
public interface CharSequence {}

public final class String implements Comparable<String>, CharSequence {
  public native int length();
  public native char charAt(int index);
  public native boolean isEmpty();
  public native boolean isBlank();
  public native String substring(int begin);
  public native String substring(int begin, int end);
  public native int indexOf(String s);
  public native int lastIndexOf(String s);
  public native boolean contains(CharSequence s);
  public native boolean startsWith(String s);
  public native boolean endsWith(String s);
  public native boolean equals(Object other);
  public native boolean equalsIgnoreCase(String other);
  public native int compareTo(String other);
  public native String toUpperCase();
  public native String toLowerCase();
  public native String trim();
  public native String strip();
  public native String concat(String s);
  public native String replace(CharSequence target, CharSequence replacement);
  public native String repeat(int count);
  public native int hashCode();
  public native String toString();
  public native char[] toCharArray();
  public native String[] split(String regex);
}

public abstract class Number {
  public native boolean equals(Object other);
  public native int compareTo(Object other);
  public native int intValue();
  public native long longValue();
  public native double doubleValue();
  public native int hashCode();
  public native String toString();
}

public final class Integer extends Number {
  public static final int MAX_VALUE = 2147483647;
  public static final int MIN_VALUE = -2147483648;
  public static native int parseInt(String s);
  public static native Integer valueOf(int i);
  public static native String toString(int i);
  public static native String toBinaryString(int i);
  public static native String toHexString(int i);
  public static native int compare(int a, int b);
  public static native int sum(int a, int b);
}

public final class Long extends Number {
  public static final long MAX_VALUE = 9223372036854775807L;
  public static final long MIN_VALUE = -9223372036854775808L;
  public static native long parseLong(String s);
}

public final class Double extends Number {
  public static final double MAX_VALUE = 1.7976931348623157E308;
  public static final double MIN_VALUE = 4.9E-324;
  public static final double POSITIVE_INFINITY = 1.0 / 0.0;
  public static final double NEGATIVE_INFINITY = -1.0 / 0.0;
  public static final double NaN = 0.0 / 0.0;
  public static native double parseDouble(String s);
  public static native Double valueOf(double d);
  public static native String toString(double d);
  public static native int compare(double a, double b);
  public static native boolean isNaN(double d);
}

public final class Boolean {
  public static final boolean TRUE = true;
  public static final boolean FALSE = false;
  public native boolean equals(Object other);
  public native boolean booleanValue();
  public native String toString();
  public native int hashCode();
  public static native boolean parseBoolean(String s);
}

public final class Character {
  public static native boolean isDigit(char c);
  public static native boolean isLetter(char c);
  public static native boolean isLetterOrDigit(char c);
  public static native boolean isUpperCase(char c);
  public static native boolean isLowerCase(char c);
  public static native boolean isWhitespace(char c);
  public static native char toUpperCase(char c);
  public static native char toLowerCase(char c);
  public static native int getNumericValue(char c);
  public static native String toString(char c);
  public native boolean equals(Object other);
  public native int compareTo(Character other);
  public native int hashCode();
  public native String toString();
  public native char charValue();
}

public final class Math {
  public static final double PI = 3.141592653589793;
  public static final double E = 2.718281828459045;
  public static native int abs(int a);
  public static native double abs(double a);
  public static native int max(int a, int b);
  public static native double max(double a, double b);
  public static native int min(int a, int b);
  public static native double min(double a, double b);
  public static native double pow(double a, double b);
  public static native double sqrt(double a);
  public static native double cbrt(double a);
  public static native double floor(double a);
  public static native double ceil(double a);
  public static native long round(double a);
  public static native double random();
  public static native double hypot(double a, double b);
  public static native double signum(double a);
  public static native int floorDiv(int a, int b);
  public static native int floorMod(int a, int b);
}
`;
