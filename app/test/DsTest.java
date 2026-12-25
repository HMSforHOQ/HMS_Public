import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Random;
import java.util.TreeMap;

import hms.dao.DoctorCalendar;
import hms.ds.AvlTreeMap;
import hms.ds.ChainHashMap;
import hms.ds.HeapPriorityQueue;
import hms.ds.LinkedStack;
import hms.ds.Trie;
import hms.ds.WeightedGraph;
import hms.util.Totp;

/** Tests that need no database: each structure runs random operations next to its java.util counterpart. */
public class DsTest {
    static int pass, fail;

    static void check(String name, boolean ok) {
        if (ok) pass++; else fail++;
        System.out.println((ok ? "PASS " : "FAIL ") + name);
    }

    public static void main(String[] args) {
        Random rnd = new Random(313);
        stack(rnd);
        hashMap(rnd);
        heap(rnd);
        avl(rnd);
        trie(rnd);
        graph(rnd);
        calendar();
        totp();
        staffRegister();
        System.out.println("\n" + pass + " passed, " + fail + " failed");
        System.exit(fail == 0 ? 0 : 1);
    }

    static void stack(Random rnd) {
        LinkedStack<Integer> mine = new LinkedStack<>();
        ArrayDeque<Integer> ref = new ArrayDeque<>();
        boolean ok = true;
        for (int i = 0; i < 20_000; i++) {
            if (rnd.nextInt(3) > 0 || ref.isEmpty()) { mine.push(i); ref.push(i); }
            else ok &= mine.pop().equals(ref.pop());
            ok &= mine.size() == ref.size();
        }
        check("LinkedStack matches ArrayDeque", ok);
    }

    static void hashMap(Random rnd) {
        ChainHashMap<Integer, Integer> mine = new ChainHashMap<>();
        Map<Integer, Integer> ref = new HashMap<>();
        boolean ok = true;
        for (int i = 0; i < 100_000; i++) {
            int k = rnd.nextInt(5000) * 1024;             // equal low bits: many collisions without mixing
            if (rnd.nextInt(3) > 0) ok &= java.util.Objects.equals(mine.put(k, i), ref.put(k, i));
            else ok &= java.util.Objects.equals(mine.remove(k), ref.remove(k));
            ok &= mine.size() == ref.size();
        }
        Map<Integer, Integer> copy = new HashMap<>();
        mine.forEach(copy::put);
        check("ChainHashMap matches HashMap", ok && copy.equals(ref));
    }

    static void heap(Random rnd) {
        HeapPriorityQueue<Integer, Integer> mine = new HeapPriorityQueue<>(Comparator.naturalOrder());
        List<HeapPriorityQueue.Entry<Integer, Integer>> live = new ArrayList<>();
        PriorityQueue<Integer> ref = new PriorityQueue<>();
        boolean ok = true;
        for (int i = 0; i < 50_000; i++) {
            int op = rnd.nextInt(10);
            if (op < 5 || live.isEmpty()) {
                int k = rnd.nextInt(1000);
                live.add(mine.insert(k, i));
                ref.add(k);
            } else if (op < 7) {
                HeapPriorityQueue.Entry<Integer, Integer> e = mine.removeMin();
                live.remove(e);
                ok &= e.key().equals(ref.poll());
            } else {
                HeapPriorityQueue.Entry<Integer, Integer> e = live.get(rnd.nextInt(live.size()));
                ref.remove(e.key());
                if (op == 7) {
                    mine.remove(e);
                    live.remove(e);
                } else {
                    int k = rnd.nextInt(1000);
                    mine.changeKey(e, k);
                    ref.add(k);
                }
            }
            ok &= mine.size() == ref.size() && (ref.isEmpty() || mine.min().key().equals(ref.peek()));
        }
        check("HeapPriorityQueue matches PriorityQueue (with changeKey and remove)", ok);
    }

    static void avl(Random rnd) {
        AvlTreeMap<Integer, Integer> mine = new AvlTreeMap<>();
        TreeMap<Integer, Integer> ref = new TreeMap<>();
        boolean ok = true;
        for (int i = 0; i < 100_000; i++) {
            int k = rnd.nextInt(3000);
            if (rnd.nextInt(5) > 1) { mine.put(k, i); ref.put(k, i); }
            else { mine.remove(k); ref.remove(k); }
            int q = rnd.nextInt(3000);
            ok &= java.util.Objects.equals(mine.floorKey(q), ref.floorKey(q))
               && java.util.Objects.equals(mine.ceilingKey(q), ref.ceilingKey(q))
               && java.util.Objects.equals(mine.get(q), ref.get(q)) && mine.size() == ref.size();
        }
        List<Integer> keys = new ArrayList<>();
        mine.forEach((k, v) -> keys.add(k));
        check("AvlTreeMap matches TreeMap", ok && keys.equals(new ArrayList<>(ref.keySet())));
        AvlTreeMap<Integer, Integer> sorted = new AvlTreeMap<>();
        for (int i = 0; i < 100_000; i++) sorted.put(i, i);
        check("AVL height for 100,000 sorted keys = " + sorted.height() + " (limit 1.44 log2 n = 24)", sorted.height() <= 24);
    }

    static void trie(Random rnd) {
        Trie<Integer> mine = new Trie<>();
        List<String> words = new ArrayList<>();
        for (int i = 0; i < 3000; i++) {
            StringBuilder w = new StringBuilder();
            for (int n = 1 + rnd.nextInt(6); n > 0; n--) w.append((char) ('a' + rnd.nextInt(4)));
            words.add(w.toString());
            mine.add(w.toString(), i);
        }
        boolean ok = true;
        for (String p : List.of("a", "ab", "dcb", "abcd", "zz", "")) {
            List<Integer> expected = new ArrayList<>();
            for (int i = 0; i < words.size(); i++) if (words.get(i).startsWith(p)) expected.add(i);
            List<Integer> found = mine.startingWith(p, 10_000);
            found.sort(null);
            ok &= found.equals(expected);
        }
        check("Trie finds exactly the words with a prefix", ok);
        Trie<String> names = new Trie<>();
        names.add("سارة علي", "ar");
        names.add("Sara  Ali", "en");
        check("Trie: Arabic, upper case and extra spaces", names.startingWith("سار", 5).equals(List.of("ar"))
                && names.startingWith("SARA a", 5).equals(List.of("en")));
        check("Trie respects the limit", mine.startingWith("a", 7).size() == 7);
    }

    static void graph(Random rnd) {
        boolean ok = true;
        for (int round = 0; round < 40; round++) {
            int n = 25;
            long[][] d = new long[n][n];
            for (long[] row : d) java.util.Arrays.fill(row, Integer.MAX_VALUE);
            WeightedGraph<Integer> g = new WeightedGraph<>();
            for (int i = 0; i < n; i++) d[i][i] = 0;
            for (int e = 0; e < 35; e++) {
                int a = rnd.nextInt(n), b = rnd.nextInt(n), w = rnd.nextInt(50);
                g.connect(a, b, w);
                if (a != b) d[a][b] = d[b][a] = Math.min(d[a][b], w);
            }
            for (int k = 0; k < n; k++) for (int i = 0; i < n; i++) for (int j = 0; j < n; j++)
                d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
            for (int a : g.vertices()) for (int b : g.vertices()) {
                WeightedGraph.Route<Integer> r = g.nearest(a, x -> x == b);
                ok &= r == null ? d[a][b] >= Integer.MAX_VALUE : r.length() == d[a][b] && r.end() == b && r.stops().get(0) == a;
            }
        }
        check("Dijkstra matches Floyd-Warshall on 40 random graphs", ok);
    }

    static void calendar() {
        DoctorCalendar c = new DoctorCalendar("Sun-Tue");
        LocalDateTime sunday = LocalDateTime.of(2027, 1, 3, 7, 0);
        c.book(LocalDateTime.of(2027, 1, 3, 8, 0));
        c.book(LocalDateTime.of(2027, 1, 3, 8, 45));
        check("next free slot skips bookings closer than 30 minutes", LocalDateTime.of(2027, 1, 3, 9, 30).equals(c.nextFree(sunday)));
        check("next free slot moves to the next working day",
                LocalDateTime.of(2027, 1, 5, 8, 0).equals(c.nextFree(sunday.withHour(16))));
    }

    static hms.model.Staff person(hms.model.Role role, int id, String first, String last) {
        hms.model.Staff s = hms.dao.StaffDao.create(role);
        s.setStaffId(id);
        s.setFirstName(first);
        s.setLastName(last);
        return s;
    }

    static void staffRegister() {
        hms.model.StaffRegister reg = new hms.model.StaffRegister();
        hms.model.Role[] roles = hms.model.Role.values();
        for (int i = 0; i < 20; i++) reg.add(person(roles[i % 6], i, "Name" + i, "Last" + (char) ('T' - i)));
        hms.model.Staff[] all = reg.search("");
        boolean sorted = all.length == 20;
        for (int i = 1; i < all.length; i++) sorted &= all[i - 1].compareTo(all[i]) <= 0;
        check("StaffRegister grows and stays sorted", sorted);
        check("StaffRegister removes from the middle", reg.remove(7) && !reg.remove(7) && reg.size() == 19
                && reg.search(7) == null && reg.search(8).getStaffId() == 8);
        check("overloaded search: number, text, text and role", reg.search(3).getFirstName().equals("Name3")
                && reg.search("NAME1").length == 11 && reg.search("name1", hms.model.Role.NURSE).length == 1);
        String units = "";
        for (hms.model.Role r : roles) units += hms.dao.StaffDao.create(r).getUnitPath() + ";";
        check("three groups of two roles, shadowed unit field: " + units, units.split("Clinical", -1).length == 3
                && units.split("Technical", -1).length == 3 && units.split("Office", -1).length == 3);
        hms.model.Staff asStaff = person(hms.model.Role.DOCTOR, 1, "A", "B");
        check("a Staff reference still calls the subclass method",
                asStaff.getUnitPath().equals("Staff / Clinical"));
    }

    static void totp() {
        String rfc = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";      // "12345678901234567890", RFC 6238 appendix B
        check("TOTP matches the RFC 6238 test vectors", Totp.code(rfc, 59 / 30).equals("287082")
                && Totp.code(rfc, 1111111109L / 30).equals("081804") && Totp.code(rfc, 1234567890L / 30).equals("005924")
                && Totp.code(rfc, 20000000000L / 30).equals("353130"));
        String s = Totp.newSecret();
        long now = Totp.currentStep();
        check("TOTP accepts the current code, rejects an old one", Totp.matchingStep(s, Totp.code(s, now)) >= now
                && Totp.matchingStep(s, Totp.code(s, now - 5)) < 0 && Totp.matchingStep(s, null) < 0);
    }
}
