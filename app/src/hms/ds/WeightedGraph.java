package hms.ds;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.function.Predicate;

/** Undirected graph with non-negative weights, stored as adjacency lists. */
public class WeightedGraph<T> {
    private final class Edge {
        final T to;
        final int weight;

        Edge(T to, int weight) {
            this.to = to;
            this.weight = weight;
        }
    }

    /** A shortest route: every place on the way and the total length. */
    public static final class Route<T> {
        private final List<T> stops;
        private final int length;

        private Route(List<T> stops, int length) {
            this.stops = stops;
            this.length = length;
        }

        public List<T> stops() { return stops; }
        public int length() { return length; }
        public T end() { return stops.get(stops.size() - 1); }
    }

    private final ChainHashMap<T, List<Edge>> adjacent = new ChainHashMap<>();

    public void connect(T a, T b, int weight) {
        if (weight < 0) {
            throw new IllegalArgumentException("Dijkstra's algorithm needs non-negative weights.");
        }
        edges(a).add(new Edge(b, weight));
        edges(b).add(new Edge(a, weight));
    }

    private List<Edge> edges(T vertex) {
        List<Edge> list = adjacent.get(vertex);
        if (list == null) {
            list = new ArrayList<>();
            adjacent.put(vertex, list);
        }
        return list;
    }

    public List<T> vertices() {
        List<T> all = new ArrayList<>();
        adjacent.forEach((v, e) -> all.add(v));
        return all;
    }

    /**
     * Dijkstra's algorithm, O((n + m) log n) with a heap: the shortest route from the start to the
     * nearest vertex that matches the goal, or null when none can be reached.
     */
    public Route<T> nearest(T start, Predicate<T> goal) {
        if (!adjacent.containsKey(start)) {
            return null;
        }
        ChainHashMap<T, HeapPriorityQueue.Entry<Integer, T>> open = new ChainHashMap<>();
        ChainHashMap<T, T> previous = new ChainHashMap<>();
        ChainHashMap<T, Boolean> finished = new ChainHashMap<>();
        HeapPriorityQueue<Integer, T> frontier = new HeapPriorityQueue<>(Comparator.naturalOrder());
        open.put(start, frontier.insert(0, start));

        while (!frontier.isEmpty()) {
            HeapPriorityQueue.Entry<Integer, T> closest = frontier.removeMin();
            T here = closest.value();
            if (goal.test(here)) {
                return new Route<>(trace(previous, here), closest.key());
            }
            finished.put(here, true);
            for (Edge e : adjacent.get(here)) {
                if (finished.containsKey(e.to)) {
                    continue;
                }
                int distance = closest.key() + e.weight;
                HeapPriorityQueue.Entry<Integer, T> known = open.get(e.to);
                if (known == null) {
                    open.put(e.to, frontier.insert(distance, e.to));
                    previous.put(e.to, here);
                } else if (distance < known.key()) {
                    frontier.changeKey(known, distance);
                    previous.put(e.to, here);
                }
            }
        }
        return null;
    }

    /** Walks back from the end; the stack turns the path the right way round. */
    private List<T> trace(ChainHashMap<T, T> previous, T end) {
        LinkedStack<T> path = new LinkedStack<>();
        for (T v = end; v != null; v = previous.get(v)) {
            path.push(v);
        }
        List<T> stops = new ArrayList<>();
        while (!path.isEmpty()) {
            stops.add(path.pop());
        }
        return stops;
    }
}
