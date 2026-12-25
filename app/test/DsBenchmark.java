import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

import hms.ds.AvlTreeMap;
import hms.ds.ChainHashMap;
import hms.ds.HeapPriorityQueue;
import hms.ds.Trie;

/**
 * Compares each structure with a plain list doing the same job (median of 7 runs, after a warm-up).
 * Prints CSV: task, n, list in microseconds, structure in microseconds - for the whole batch of operations.
 */
public class DsBenchmark {
    static final int OPS = 1000;
    static long sink;

    static double time(Runnable r) {
        long[] t = new long[9];
        for (int i = 0; i < t.length; i++) {
            long s = System.nanoTime();
            r.run();
            t[i] = System.nanoTime() - s;
        }
        long[] kept = java.util.Arrays.copyOfRange(t, 2, t.length);
        java.util.Arrays.sort(kept);
        return kept[kept.length / 2] / 1000.0;
    }

    public static void main(String[] args) {
        run(1000, false);
        run(2000, false);
        System.out.println("task,n,list_us,structure_us");
        for (int n : new int[] {1000, 2000, 4000, 8000, 16000, 32000}) run(n, true);
        if (sink == 42) System.out.println();
    }

    static void run(int n, boolean print) {
        Random rnd = new Random(n);
        int[] keys = rnd.ints(n, 0, Integer.MAX_VALUE).toArray();
        int[] probes = rnd.ints(OPS, 0, Integer.MAX_VALUE).toArray();

        // call the most urgent patient, then a new one arrives (queue stays at n)
        List<Integer> list = new ArrayList<>();
        HeapPriorityQueue<Integer, Integer> heap = new HeapPriorityQueue<>(Comparator.naturalOrder());
        for (int k : keys) { list.add(k); heap.insert(k, k); }
        report(print, "triage", n, time(() -> {
            for (int p : probes) {
                int best = 0;
                for (int i = 1; i < list.size(); i++) if (list.get(i) < list.get(best)) best = i;
                sink += list.set(best, p);
            }
        }), time(() -> { for (int p : probes) { sink += heap.removeMin().key(); heap.insert(p, p); } }));

        // next appointment at or after a time
        AvlTreeMap<Integer, Integer> tree = new AvlTreeMap<>();
        ChainHashMap<Integer, Integer> hash = new ChainHashMap<>();
        List<Integer> plain = new ArrayList<>();
        for (int k : keys) { tree.put(k, k); hash.put(k, k); plain.add(k); }
        report(print, "calendar", n, time(() -> {
            for (int p : probes) {
                Integer best = null;
                for (Integer k : plain) if (k >= p && (best == null || k < best)) best = k;
                if (best != null) sink += best;
            }
        }), time(() -> { for (int p : probes) { Integer k = tree.ceilingKey(p); if (k != null) sink += k; } }));

        // exact lookup by key
        report(print, "lookup", n, time(() -> {
            for (int i = 0; i < OPS; i++) { sink += plain.indexOf(keys[probes[i] % n]); }
        }), time(() -> { for (int i = 0; i < OPS; i++) sink += hash.get(keys[probes[i] % n]); }));

        // first 20 names with a prefix
        String[] names = new String[n];
        Trie<Integer> trie = new Trie<>();
        for (int i = 0; i < n; i++) {
            StringBuilder w = new StringBuilder();
            for (int c = 0; c < 10; c++) w.append((char) ('a' + rnd.nextInt(26)));
            names[i] = w.toString();
            trie.add(names[i], i);
        }
        report(print, "search", n, time(() -> {
            for (int p : probes) {
                String prefix = names[p % n].substring(0, 4);
                int found = 0;
                for (int i = 0; i < n && found < 20; i++) if (names[i].startsWith(prefix)) found++;
                sink += found;
            }
        }), time(() -> { for (int p : probes) sink += trie.startingWith(names[p % n].substring(0, 4), 20).size(); }));
    }

    static void report(boolean print, String task, int n, double list, double structure) {
        if (print) System.out.printf(java.util.Locale.ROOT, "%s,%d,%.1f,%.1f%n", task, n, list, structure);
    }
}
