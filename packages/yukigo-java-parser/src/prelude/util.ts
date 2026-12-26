/**
 * `java.util`: collections written in Java. `ArrayList` keeps its elements in
 * native storage (see `natives/collections.ts`) for indexed access; whatever
 * compares elements (`indexOf`, `contains`, `remove(Object)`, sets, and the
 * maps of maps.ts) is Java, so it uses the elements' own `equals`. Lookups
 * are linear.
 */
export const utilSource = `
public interface Iterator<E> {
  boolean hasNext();
  E next();
}
public interface Iterable<T> {
  Iterator<T> iterator();
  default void forEach(Consumer<T> action) {
    for (T item : this) action.accept(item);
  }
}
public interface Collection<E> extends Iterable<E> {
  int size();
  boolean isEmpty();
  boolean contains(Object element);
  boolean add(E element);
  boolean remove(Object element);
  boolean removeIf(Predicate<E> filter);
  boolean addAll(Collection<E> other);
  void clear();
}
public interface List<E> extends Collection<E> {
  E get(int index);
  E set(int index, E element);
  void add(int index, E element);
  E remove(int index);
  int indexOf(Object element);
  int lastIndexOf(Object element);
  void sort(Comparator<E> comparator);
  void replaceAll(UnaryOperator<E> operator);
  List<E> subList(int from, int to);
  static <E> List<E> of(E... items) {
    ArrayList<E> list = new ArrayList<>();
    for (E item : items) list.add(item);
    return list;
  }
}
public interface Set<E> extends Collection<E> {
  static <E> Set<E> of(E... items) {
    HashSet<E> set = new HashSet<>();
    for (E item : items) set.add(item);
    return set;
  }
}
public abstract class AbstractCollection<E> implements Collection<E> {
  public boolean isEmpty() { return size() == 0; }
  public boolean contains(Object element) {
    for (E item : this) {
      if (element == null ? item == null : element.equals(item)) return true;
    }
    return false;
  }
  public boolean addAll(Collection<E> other) {
    boolean changed = false;
    for (E item : other) {
      if (add(item)) changed = true;
    }
    return changed;
  }
  public String toString() {
    String text = "[";
    boolean first = true;
    for (E item : this) {
      if (!first) text += ", ";
      text += item;
      first = false;
    }
    return text + "]";
  }
}

public class ArrayList<E> extends AbstractCollection<E> implements List<E> {
  public ArrayList() {}
  public ArrayList(int capacity) {}
  public ArrayList(Collection<E> other) { addAll(other); }
  public native boolean add(E element);
  public native void add(int index, E element);
  public native E get(int index);
  public native E set(int index, E element);
  public native E remove(int index);
  public native int size();
  public native void clear();
  public boolean remove(Object element) {
    int index = indexOf(element);
    if (index < 0) return false;
    remove(index);
    return true;
  }
  public int indexOf(Object element) {
    for (int i = 0; i < size(); i++) {
      if (element == null ? get(i) == null : element.equals(get(i))) return i;
    }
    return -1;
  }
  public int lastIndexOf(Object element) {
    for (int i = size() - 1; i >= 0; i--) {
      if (element == null ? get(i) == null : element.equals(get(i))) return i;
    }
    return -1;
  }
  public boolean contains(Object element) { return indexOf(element) >= 0; }
  public Iterator<E> iterator() { return new Itr(); }
  public boolean removeIf(Predicate<E> filter) {
    boolean removed = false;
    for (int i = size() - 1; i >= 0; i--) {
      if (filter.test(get(i))) {
        remove(i);
        removed = true;
      }
    }
    return removed;
  }
  public void replaceAll(UnaryOperator<E> operator) {
    for (int i = 0; i < size(); i++) set(i, operator.apply(get(i)));
  }
  /** A stable insertion sort; a null comparator sorts by natural order. */
  public void sort(Comparator<E> comparator) {
    Comparator<E> order = comparator == null ? Comparator.naturalOrder() : comparator;
    for (int i = 1; i < size(); i++) {
      E item = get(i);
      int j = i - 1;
      while (j >= 0 && order.compare(get(j), item) > 0) {
        set(j + 1, get(j));
        j--;
      }
      set(j + 1, item);
    }
  }
  public List<E> subList(int from, int to) {
    ArrayList<E> part = new ArrayList<>();
    for (int i = from; i < to; i++) part.add(get(i));
    return part;
  }
  public boolean equals(Object other) {
    if (!(other instanceof ArrayList)) return false;
    ArrayList<E> that = (ArrayList<E>) other;
    if (that.size() != size()) return false;
    for (int i = 0; i < size(); i++) {
      E mine = get(i);
      if (mine == null ? that.get(i) != null : !mine.equals(that.get(i))) return false;
    }
    return true;
  }
  private class Itr implements Iterator<E> {
    private int index = 0;
    public boolean hasNext() { return index < size(); }
    public E next() {
      E item = get(index);
      index++;
      return item;
    }
  }
}

public class HashSet<E> extends AbstractCollection<E> implements Set<E> {
  private ArrayList<E> items = new ArrayList<>();
  public HashSet() {}
  public HashSet(Collection<E> other) { addAll(other); }
  public boolean add(E element) {
    if (items.contains(element)) return false;
    items.add(element);
    return true;
  }
  public boolean remove(Object element) { return items.remove(element); }
  public boolean removeIf(Predicate<E> filter) { return items.removeIf(filter); }
  public boolean contains(Object element) { return items.contains(element); }
  public int size() { return items.size(); }
  public void clear() { items.clear(); }
  public Iterator<E> iterator() { return items.iterator(); }
}

`;
