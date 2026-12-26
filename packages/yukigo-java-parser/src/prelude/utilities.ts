/** `java.util.Collections` and `java.util.Arrays`, written in Java. */
export const utilitiesSource = `
public class Collections {
  public static <T> void sort(List<T> list) { list.sort(null); }
  public static <T> void sort(List<T> list, Comparator<T> comparator) { list.sort(comparator); }
  public static <T> void reverse(List<T> list) {
    for (int i = 0, j = list.size() - 1; i < j; i++, j--) {
      T item = list.get(i);
      list.set(i, list.get(j));
      list.set(j, item);
    }
  }
  public static <T> T max(Collection<T> items) {
    T best = null;
    for (T item : items) if (best == null || item.compareTo(best) > 0) best = item;
    return best;
  }
  public static <T> T min(Collection<T> items) {
    T best = null;
    for (T item : items) if (best == null || item.compareTo(best) < 0) best = item;
    return best;
  }
}

public class Arrays {
  public static <T> List<T> asList(T... items) {
    ArrayList<T> list = new ArrayList<>();
    for (T item : items) list.add(item);
    return list;
  }
  public static String toString(Object[] items) {
    if (items == null) return "null";
    String text = "[";
    for (int i = 0; i < items.length; i++) {
      if (i > 0) text += ", ";
      text += items[i];
    }
    return text + "]";
  }
  /** A stable insertion sort by natural order. */
  public static void sort(Object[] items) {
    for (int i = 1; i < items.length; i++) {
      Object item = items[i];
      int j = i - 1;
      while (j >= 0 && items[j].compareTo(item) > 0) {
        items[j + 1] = items[j];
        j--;
      }
      items[j + 1] = item;
    }
  }
}
`;
