/**
 * `java.util.function` and `Comparator`: functional interfaces, with their
 * default and static methods, written in Java. A lambda is an instance of an
 * anonymous class of one of them (lowering/lambdas.ts). A default method that
 * builds a lambda over `this` names it through a local, since `this` in a
 * lambda is the enclosing instance.
 */
export const functionSource = `
public interface Runnable { void run(); }

public interface Supplier<T> { T get(); }

public interface Consumer<T> {
  void accept(T t);
  default Consumer<T> andThen(Consumer<T> after) {
    Consumer<T> first = this;
    return t -> { first.accept(t); after.accept(t); };
  }
}

public interface BiConsumer<T, U> { void accept(T t, U u); }

public interface Function<T, R> {
  R apply(T t);
  default <V> Function<T, V> andThen(Function<R, V> after) {
    Function<T, R> first = this;
    return t -> after.apply(first.apply(t));
  }
  default <V> Function<V, R> compose(Function<V, T> before) {
    Function<T, R> last = this;
    return v -> last.apply(before.apply(v));
  }
  static <T> Function<T, T> identity() { return t -> t; }
}

public interface BiFunction<T, U, R> {
  R apply(T t, U u);
  default <V> BiFunction<T, U, V> andThen(Function<R, V> after) {
    BiFunction<T, U, R> first = this;
    return (t, u) -> after.apply(first.apply(t, u));
  }
}

public interface UnaryOperator<T> extends Function<T, T> {
  static <T> UnaryOperator<T> identity() { return t -> t; }
}

public interface BinaryOperator<T> extends BiFunction<T, T, T> {}

public interface ToIntFunction<T> { int applyAsInt(T value); }

public interface ToDoubleFunction<T> { double applyAsDouble(T value); }

public interface IntBinaryOperator { int applyAsInt(int left, int right); }

public interface IntUnaryOperator { int applyAsInt(int operand); }

public interface IntPredicate { boolean test(int value); }

public interface Predicate<T> {
  boolean test(T t);
  default Predicate<T> and(Predicate<T> other) {
    Predicate<T> first = this;
    return t -> first.test(t) && other.test(t);
  }
  default Predicate<T> or(Predicate<T> other) {
    Predicate<T> first = this;
    return t -> first.test(t) || other.test(t);
  }
  default Predicate<T> negate() {
    Predicate<T> first = this;
    return t -> !first.test(t);
  }
  static <T> Predicate<T> not(Predicate<T> target) { return target.negate(); }
  static <T> Predicate<T> isEqual(Object target) { return t -> target == null ? t == null : target.equals(t); }
}

public interface BiPredicate<T, U> { boolean test(T t, U u); }

public interface Comparator<T> {
  int compare(T a, T b);
  default Comparator<T> reversed() {
    Comparator<T> forward = this;
    return (a, b) -> forward.compare(b, a);
  }
  default Comparator<T> thenComparing(Comparator<T> other) {
    Comparator<T> first = this;
    return (a, b) -> {
      int result = first.compare(a, b);
      return result != 0 ? result : other.compare(a, b);
    };
  }
  static <T, U> Comparator<T> comparing(Function<T, U> key) {
    return (a, b) -> {
      U ka = key.apply(a);
      U kb = key.apply(b);
      return ka.compareTo(kb);
    };
  }
  static <T> Comparator<T> comparingInt(ToIntFunction<T> key) {
    return (a, b) -> Integer.compare(key.applyAsInt(a), key.applyAsInt(b));
  }
  static <T> Comparator<T> comparingDouble(ToDoubleFunction<T> key) {
    return (a, b) -> Double.compare(key.applyAsDouble(a), key.applyAsDouble(b));
  }
  static <T> Comparator<T> naturalOrder() { return (a, b) -> a.compareTo(b); }
  static <T> Comparator<T> reverseOrder() { return (a, b) -> b.compareTo(a); }
}
`;
