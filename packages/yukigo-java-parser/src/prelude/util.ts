/** `java.util`: lists and maps, whose methods are natives (see `natives/collections.ts`). */
export const utilSource = `
public interface Iterable<T> {}
public interface Collection<E> extends Iterable<E> {
  int size();
  boolean isEmpty();
}
public interface List<E> extends Collection<E> {}
public interface Map<K, V> {}

public class ArrayList<E> implements List<E> {
  public ArrayList() {}
  public ArrayList(int capacity) {}
  public native boolean add(E element);
  public native void add(int index, E element);
  public native E get(int index);
  public native E set(int index, E element);
  public native E remove(int index);
  public native int size();
  public native boolean isEmpty();
  public native boolean contains(Object element);
  public native int indexOf(Object element);
  public native void clear();
  public native boolean addAll(Collection<E> other);
  public native String toString();
}

public class HashMap<K, V> implements Map<K, V> {
  public HashMap() {}
  public native V put(K key, V value);
  public native V get(Object key);
  public native V getOrDefault(Object key, V fallback);
  public native boolean containsKey(Object key);
  public native V remove(Object key);
  public native int size();
  public native boolean isEmpty();
  public native void clear();
  public native ArrayList<K> keySet();
  public native ArrayList<V> values();
}
`;
