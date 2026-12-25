package hms.dao;

import java.sql.SQLException;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import hms.db.Db;
import hms.ds.WeightedGraph;
import hms.ds.WeightedGraph.Route;

/** The corridors of the hospital as a weighted graph, with shortest routes between places. */
public class HospitalMap {
    private final WeightedGraph<String> graph = new WeightedGraph<>();

    public HospitalMap() throws SQLException {
        for (Object[] r : Db.query("SELECT place_a, place_b, metres FROM corridor")) {
            graph.connect((String) r[0], (String) r[1], ((Number) r[2]).intValue());
        }
    }

    public List<String> places() {
        List<String> list = graph.vertices();
        list.sort(null);
        return list;
    }

    public Route<String> route(String from, String to) {
        return graph.nearest(from, to::equals);
    }

    /** The closest patient room with a free bed (operating rooms are not used for admission), or null. */
    public Route<String> nearestFreeRoom(String from) throws SQLException {
        Set<String> free = new HashSet<>();
        for (Object[] r : Db.query("SELECT room_number FROM room r WHERE type <> 'Operation' AND status <> 'Maintenance' "
                + "AND (SELECT COUNT(*) FROM patient p WHERE p.room_id = r.room_id) < capacity")) {
            free.add((String) r[0]);
        }
        return graph.nearest(from, free::contains);
    }

    public static String describe(Route<String> route) {
        return String.join("  →  ", route.stops()) + "   (" + route.length() + " m)";
    }
}
