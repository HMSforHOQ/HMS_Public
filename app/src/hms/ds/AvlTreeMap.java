package hms.ds;

import java.util.function.BiConsumer;

/**
 * Sorted map on an AVL tree: the heights of the two subtrees of any node differ by at most one,
 * so the height is O(log n) and so are get, put, remove, floorKey and ceilingKey.
 */
public class AvlTreeMap<K extends Comparable<? super K>, V> {
    private static final class Node<K, V> {
        K key;
        V value;
        int height = 1;
        Node<K, V> left;
        Node<K, V> right;

        Node(K key, V value) {
            this.key = key;
            this.value = value;
        }
    }

    private Node<K, V> root;
    private int size;

    public V get(K key) {
        Node<K, V> n = root;
        while (n != null) {
            int c = key.compareTo(n.key);
            if (c == 0) {
                return n.value;
            }
            n = c < 0 ? n.left : n.right;
        }
        return null;
    }

    public void put(K key, V value) {
        root = put(root, key, value);
    }

    private Node<K, V> put(Node<K, V> n, K key, V value) {
        if (n == null) {
            size++;
            return new Node<>(key, value);
        }
        int c = key.compareTo(n.key);
        if (c == 0) {
            n.value = value;
            return n;
        }
        if (c < 0) {
            n.left = put(n.left, key, value);
        } else {
            n.right = put(n.right, key, value);
        }
        return balance(n);
    }

    public void remove(K key) {
        root = remove(root, key);
    }

    private Node<K, V> remove(Node<K, V> n, K key) {
        if (n == null) {
            return null;
        }
        int c = key.compareTo(n.key);
        if (c < 0) {
            n.left = remove(n.left, key);
        } else if (c > 0) {
            n.right = remove(n.right, key);
        } else if (n.left == null || n.right == null) {
            size--;
            return n.left == null ? n.right : n.left;
        } else {
            Node<K, V> next = n.right;                 // two children: take the place of the successor
            while (next.left != null) {
                next = next.left;
            }
            n.key = next.key;
            n.value = next.value;
            n.right = remove(n.right, next.key);
        }
        return balance(n);
    }

    /** Largest key that is not after the given key, or null. */
    public K floorKey(K key) {
        K best = null;
        Node<K, V> n = root;
        while (n != null) {
            if (n.key.compareTo(key) <= 0) {
                best = n.key;
                n = n.right;
            } else {
                n = n.left;
            }
        }
        return best;
    }

    /** Smallest key that is not before the given key, or null. */
    public K ceilingKey(K key) {
        K best = null;
        Node<K, V> n = root;
        while (n != null) {
            if (n.key.compareTo(key) >= 0) {
                best = n.key;
                n = n.left;
            } else {
                n = n.right;
            }
        }
        return best;
    }

    /** In-order traversal: visits the entries from the smallest key to the largest. */
    public void forEach(BiConsumer<? super K, ? super V> action) {
        visit(root, action);
    }

    private void visit(Node<K, V> n, BiConsumer<? super K, ? super V> action) {
        if (n != null) {
            visit(n.left, action);
            action.accept(n.key, n.value);
            visit(n.right, action);
        }
    }

    public int size() {
        return size;
    }

    /** Number of levels; used by the tests to prove that the tree stays balanced. */
    public int height() {
        return height(root);
    }

    private static int height(Node<?, ?> n) {
        return n == null ? 0 : n.height;
    }

    private static void measure(Node<?, ?> n) {
        n.height = 1 + Math.max(height(n.left), height(n.right));
    }

    private static <K, V> Node<K, V> balance(Node<K, V> n) {
        measure(n);
        int lean = height(n.left) - height(n.right);
        if (lean > 1) {
            if (height(n.left.left) < height(n.left.right)) {
                n.left = rotateLeft(n.left);
            }
            return rotateRight(n);
        }
        if (lean < -1) {
            if (height(n.right.right) < height(n.right.left)) {
                n.right = rotateRight(n.right);
            }
            return rotateLeft(n);
        }
        return n;
    }

    private static <K, V> Node<K, V> rotateRight(Node<K, V> n) {
        Node<K, V> up = n.left;
        n.left = up.right;
        up.right = n;
        measure(n);
        measure(up);
        return up;
    }

    private static <K, V> Node<K, V> rotateLeft(Node<K, V> n) {
        Node<K, V> up = n.right;
        n.right = up.left;
        up.left = n;
        measure(n);
        measure(up);
        return up;
    }
}
