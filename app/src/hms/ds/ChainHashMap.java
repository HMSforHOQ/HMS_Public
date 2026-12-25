package hms.ds;

import java.util.function.BiConsumer;

/**
 * Hash table with separate chaining. The table doubles when it is 75% full, so
 * get, put and remove take O(1) expected time (O(n) if every key collides).
 */
public class ChainHashMap<K, V> {
    private static final class Node<K, V> {
        final K key;
        final int hash;
        V value;
        Node<K, V> next;

        Node(K key, int hash, V value, Node<K, V> next) {
            this.key = key;
            this.hash = hash;
            this.value = value;
            this.next = next;
        }
    }

    private Node<K, V>[] buckets = table(8);
    private int size;

    @SuppressWarnings("unchecked")
    private static <K, V> Node<K, V>[] table(int length) {
        return (Node<K, V>[]) new Node<?, ?>[length];
    }

    /** Mixes the high bits in, because only the low bits choose the bucket. */
    private static int hash(Object key) {
        int h = key.hashCode();
        return h ^ (h >>> 16);
    }

    private Node<K, V> find(K key) {
        int h = hash(key);
        Node<K, V> n = buckets[h & (buckets.length - 1)];
        while (n != null && !(n.hash == h && n.key.equals(key))) {
            n = n.next;
        }
        return n;
    }

    public V get(K key) {
        Node<K, V> n = find(key);
        return n == null ? null : n.value;
    }

    public boolean containsKey(K key) {
        return find(key) != null;
    }

    /** Stores the value and returns the one it replaced, or null. */
    public V put(K key, V value) {
        Node<K, V> n = find(key);
        if (n != null) {
            V old = n.value;
            n.value = value;
            return old;
        }
        if (size >= buckets.length * 3 / 4) {
            grow();
        }
        int h = hash(key);
        int i = h & (buckets.length - 1);
        buckets[i] = new Node<>(key, h, value, buckets[i]);
        size++;
        return null;
    }

    /** Removes the key and returns its value, or null when it was not there. */
    public V remove(K key) {
        int h = hash(key);
        int i = h & (buckets.length - 1);
        Node<K, V> before = null;
        for (Node<K, V> n = buckets[i]; n != null; before = n, n = n.next) {
            if (n.hash == h && n.key.equals(key)) {
                if (before == null) {
                    buckets[i] = n.next;
                } else {
                    before.next = n.next;
                }
                size--;
                return n.value;
            }
        }
        return null;
    }

    /** Visits every entry, in no particular order. */
    public void forEach(BiConsumer<? super K, ? super V> action) {
        for (Node<K, V> head : buckets) {
            for (Node<K, V> n = head; n != null; n = n.next) {
                action.accept(n.key, n.value);
            }
        }
    }

    public int size() {
        return size;
    }

    private void grow() {
        Node<K, V>[] old = buckets;
        buckets = table(old.length * 2);
        for (Node<K, V> head : old) {
            Node<K, V> n = head;
            while (n != null) {
                Node<K, V> next = n.next;
                int i = n.hash & (buckets.length - 1);
                n.next = buckets[i];
                buckets[i] = n;
                n = next;
            }
        }
    }
}
