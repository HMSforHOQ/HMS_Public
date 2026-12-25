package hms.ds;

import java.util.Arrays;
import java.util.Comparator;
import java.util.NoSuchElementException;

/**
 * Adaptable priority queue on an array-based binary heap: the smallest key comes out first.
 * insert, removeMin, remove and changeKey are O(log n); min is O(1).
 * insert returns an entry; keep it to change that element's priority later.
 */
public class HeapPriorityQueue<K, V> {
    /** An element of the queue. It remembers its place in the array, so it can be found in O(1). */
    public static final class Entry<K, V> {
        private K key;
        private final V value;
        private int index;

        private Entry(K key, V value, int index) {
            this.key = key;
            this.value = value;
            this.index = index;
        }

        public K key() { return key; }
        public V value() { return value; }
    }

    private final Comparator<? super K> order;
    private Entry<K, V>[] heap = array(16);
    private int size;

    public HeapPriorityQueue(Comparator<? super K> order) {
        this.order = order;
    }

    @SuppressWarnings("unchecked")
    private static <K, V> Entry<K, V>[] array(int length) {
        return (Entry<K, V>[]) new Entry<?, ?>[length];
    }

    public Entry<K, V> insert(K key, V value) {
        if (size == heap.length) {
            heap = Arrays.copyOf(heap, size * 2);
        }
        Entry<K, V> e = new Entry<>(key, value, size);
        heap[size++] = e;
        up(e.index);
        return e;
    }

    public Entry<K, V> min() {
        if (size == 0) {
            throw new NoSuchElementException("The queue is empty.");
        }
        return heap[0];
    }

    public Entry<K, V> removeMin() {
        Entry<K, V> e = min();
        remove(e);
        return e;
    }

    public void remove(Entry<K, V> e) {
        int i = check(e);
        swap(i, size - 1);
        heap[--size] = null;
        e.index = -1;
        if (i < size) {
            restore(i);
        }
    }

    public void changeKey(Entry<K, V> e, K key) {
        int i = check(e);
        e.key = key;
        restore(i);
    }

    public int size() {
        return size;
    }

    public boolean isEmpty() {
        return size == 0;
    }

    private int check(Entry<K, V> e) {
        if (e.index < 0 || e.index >= size || heap[e.index] != e) {
            throw new IllegalArgumentException("This entry is not in the queue.");
        }
        return e.index;
    }

    private boolean less(int i, int j) {
        return order.compare(heap[i].key, heap[j].key) < 0;
    }

    /** Moves the entry up or down until its parent is not larger and its children are not smaller. */
    private void restore(int i) {
        if (i > 0 && less(i, (i - 1) / 2)) {
            up(i);
        } else {
            down(i);
        }
    }

    private void up(int i) {
        while (i > 0 && less(i, (i - 1) / 2)) {
            swap(i, (i - 1) / 2);
            i = (i - 1) / 2;
        }
    }

    private void down(int i) {
        while (2 * i + 1 < size) {
            int child = 2 * i + 1;
            if (child + 1 < size && less(child + 1, child)) {
                child++;
            }
            if (!less(child, i)) {
                return;
            }
            swap(i, child);
            i = child;
        }
    }

    private void swap(int i, int j) {
        Entry<K, V> t = heap[i];
        heap[i] = heap[j];
        heap[j] = t;
        heap[i].index = i;
        heap[j].index = j;
    }
}
