package hms.ds;

import java.util.NoSuchElementException;

/** Last-in, first-out stack on a singly linked list. Every operation is O(1). */
public class LinkedStack<E> {
    private static final class Node<E> {
        final E value;
        final Node<E> below;

        Node(E value, Node<E> below) {
            this.value = value;
            this.below = below;
        }
    }

    private Node<E> top;
    private int size;

    public void push(E value) {
        top = new Node<>(value, top);
        size++;
    }

    public E pop() {
        if (top == null) {
            throw new NoSuchElementException("The stack is empty.");
        }
        E value = top.value;
        top = top.below;
        size--;
        return value;
    }

    public int size() {
        return size;
    }

    public boolean isEmpty() {
        return size == 0;
    }
}
