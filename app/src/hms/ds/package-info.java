/**
 * Data structures written for HMS instead of using the java.util versions, each used by a real feature.
 * (Plain ArrayList is still used for result lists.)
 * Chapter numbers refer to Goodrich, Tamassia and Goldwasser, "Data Structures and Algorithms in Java", 6th ed.
 *
 * <pre>
 * LinkedStack        ch. 6    undo of the last triage call; rebuilding a route
 * HeapPriorityQueue  ch. 9    emergency triage order; frontier of Dijkstra's algorithm
 * ChainHashMap       ch. 10   vertices of the hospital map; children of trie nodes
 * AvlTreeMap         ch. 11   a doctor's appointments ordered by time (next free slot)
 * Trie               ch. 13   patient search while typing
 * WeightedGraph      ch. 14   hospital map and shortest routes
 * </pre>
 */
package hms.ds;
