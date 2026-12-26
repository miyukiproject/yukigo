/**
 * `java.util` maps: `Map`, `Map.Entry` and `HashMap`, written in Java over
 * two lists, so keys are compared by their own `equals`. Lookups are linear.
 */
export const mapsSource = `
public interface Map<K, V> {
  V get(Object key);
  V put(K key, V value);
  V putIfAbsent(K key, V value);
  V getOrDefault(Object key, V fallback);
  boolean containsKey(Object key);
  boolean containsValue(Object value);
  V remove(Object key);
  int size();
  boolean isEmpty();
  void clear();
  List<K> keySet();
  List<V> values();
  List<Entry<K, V>> entrySet();
  void forEach(BiConsumer<K, V> action);
  V merge(K key, V value, BiFunction<V, V, V> remapping);
  V computeIfAbsent(K key, Function<K, V> mapping);
  /** \`Map.Entry\`: a member class, so a program's own \`Entry\` does not replace it. */
  class Entry<K, V> {
    private K key;
    private V value;
    public Entry(K key, V value) {
      this.key = key;
      this.value = value;
    }
    public K getKey() { return key; }
    public V getValue() { return value; }
    public String toString() { return key + "=" + value; }
  }
}

public class HashMap<K, V> implements Map<K, V> {
  private ArrayList<K> keys = new ArrayList<>();
  private ArrayList<V> values = new ArrayList<>();
  public HashMap() {}
  public V put(K key, V value) {
    int index = keys.indexOf(key);
    if (index < 0) {
      keys.add(key);
      values.add(value);
      return null;
    }
    return values.set(index, value);
  }
  public V putIfAbsent(K key, V value) {
    int index = keys.indexOf(key);
    if (index < 0) {
      keys.add(key);
      values.add(value);
      return null;
    }
    return values.get(index);
  }
  public V get(Object key) {
    int index = keys.indexOf(key);
    return index < 0 ? null : values.get(index);
  }
  public V getOrDefault(Object key, V fallback) {
    int index = keys.indexOf(key);
    return index < 0 ? fallback : values.get(index);
  }
  public boolean containsKey(Object key) { return keys.indexOf(key) >= 0; }
  public boolean containsValue(Object value) { return values.indexOf(value) >= 0; }
  public V remove(Object key) {
    int index = keys.indexOf(key);
    if (index < 0) return null;
    keys.remove(index);
    return values.remove(index);
  }
  public int size() { return keys.size(); }
  public boolean isEmpty() { return keys.size() == 0; }
  public void clear() {
    keys.clear();
    values.clear();
  }
  public void forEach(BiConsumer<K, V> action) {
    for (int i = 0; i < keys.size(); i++) action.accept(keys.get(i), values.get(i));
  }
  public V merge(K key, V value, BiFunction<V, V, V> remapping) {
    int index = keys.indexOf(key);
    if (index < 0) {
      keys.add(key);
      values.add(value);
      return value;
    }
    V merged = remapping.apply(values.get(index), value);
    values.set(index, merged);
    return merged;
  }
  public V computeIfAbsent(K key, Function<K, V> mapping) {
    int index = keys.indexOf(key);
    if (index >= 0) return values.get(index);
    V value = mapping.apply(key);
    keys.add(key);
    values.add(value);
    return value;
  }
  public ArrayList<K> keySet() { return new ArrayList<>(keys); }
  public ArrayList<V> values() { return new ArrayList<>(values); }
  public ArrayList<Entry<K, V>> entrySet() {
    ArrayList<Entry<K, V>> entries = new ArrayList<>();
    for (int i = 0; i < keys.size(); i++) entries.add(new Entry<>(keys.get(i), values.get(i)));
    return entries;
  }
  public String toString() {
    String text = "{";
    for (int i = 0; i < keys.size(); i++) {
      if (i > 0) text += ", ";
      text += keys.get(i) + "=" + values.get(i);
    }
    return text + "}";
  }
}
`;
