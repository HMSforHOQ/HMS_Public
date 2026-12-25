package hms.ds;

import java.util.ArrayList;
import java.util.List;

/**
 * Prefix tree: each path from the root spells a word. Reaching the node of a prefix takes
 * O(length of the prefix), no matter how many words are stored.
 */
public class Trie<V> {
    private static final class Node<V> {
        final ChainHashMap<Character, Node<V>> children = new ChainHashMap<>();
        final List<V> values = new ArrayList<>(1);
    }

    private final Node<V> root = new Node<>();

    /** Stores a value under a word. The same word can have several values (two patients named Sara). */
    public void add(String word, V value) {
        Node<V> n = root;
        for (char c : normalize(word).toCharArray()) {
            Node<V> next = n.children.get(c);
            if (next == null) {
                next = new Node<>();
                n.children.put(c, next);
            }
            n = next;
        }
        n.values.add(value);
    }

    /** Up to {@code limit} different values whose word starts with the prefix. */
    public List<V> startingWith(String prefix, int limit) {
        List<V> found = new ArrayList<>();
        Node<V> n = root;
        for (char c : normalize(prefix).toCharArray()) {
            n = n.children.get(c);
            if (n == null) {
                return found;
            }
        }
        collect(n, found, limit);
        return found;
    }

    private void collect(Node<V> n, List<V> found, int limit) {
        for (V v : n.values) {
            if (found.size() < limit && !found.contains(v)) {
                found.add(v);
            }
        }
        if (found.size() < limit) {
            n.children.forEach((c, child) -> {
                if (found.size() < limit) {
                    collect(child, found, limit);
                }
            });
        }
    }

    private static String normalize(String s) {
        return s.trim().toLowerCase(java.util.Locale.ROOT).replaceAll("\\s+", " ");
    }
}
