export class LinkedListNode {
    data;
    next;
    prev;
    constructor(data) {
        this.data = data;
        this.next = null;
        this.prev = null;
    }
    hasPrev() {
        return this.prev !== null;
    }
    hasNext() {
        return this.next !== null;
    }
}
export class CircularLinkedList {
    length;
    head;
    constructor() {
        this.length = 0;
        this.head = null;
    }
    isEmpty() {
        return this.head === null;
    }
    start() {
        if (this.head === null)
            return null;
        return this.head.data;
    }
    push(data) {
        const node = new LinkedListNode(data);
        if (!this.head) {
            this.head = node;
            node.prev = node;
            node.next = node;
        }
        else {
            node.prev = this.head.prev;
            node.next = this.head;
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            this.head.prev.next = node;
            this.head.prev = node;
        }
        this.length++;
        return node;
    }
    insertAfter(prevNode, data) {
        const node = new LinkedListNode(data);
        node.prev = prevNode;
        node.next = prevNode.next;
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        prevNode.next.prev = node;
        prevNode.next = node;
        this.length++;
        return node;
    }
    last() {
        if (this.head) {
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            return this.head.prev;
        }
        else
            return undefined;
    }
    /**
     * Returns an iterator over the values
     */
    *values() {
        let current = this.head;
        if (current !== null) {
            yield current.data;
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            while (current.next !== this.head) {
                // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                current = current.next;
                // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                yield current.data;
            }
        }
    }
}
export class LinkedList {
    length;
    head;
    tail;
    constructor() {
        this.length = 0;
        this.head = this.tail = null;
    }
    isEmpty() {
        return this.head === null;
    }
    clear() {
        this.length = 0;
        this.head = this.tail = null;
    }
    front() {
        if (this.head === null)
            return null;
        return this.head.data;
    }
    back() {
        if (this.tail === null)
            return null;
        return this.tail.data;
    }
    /**
     * remove at head in O(1)
     */
    dequeue() {
        if (this.head) {
            const value = this.head.data;
            this.head = this.head.next;
            if (!this.head) {
                this.tail = null;
            }
            else {
                this.head.prev = null;
            }
            this.length--;
            return value;
        }
        return undefined;
    }
    /**
     * remove at tail in O(1)
     */
    pop() {
        if (this.tail) {
            const value = this.tail.data;
            this.tail = this.tail.prev;
            if (!this.tail) {
                this.head = null;
            }
            else {
                this.tail.next = null;
            }
            this.length--;
            return value;
        }
        return undefined;
    }
    /**
     * add at head in O(1)
     */
    queue(data) {
        const node = new LinkedListNode(data);
        if (!this.tail) {
            this.tail = node;
        }
        if (this.head) {
            this.head.prev = node;
            node.next = this.head;
        }
        this.head = node;
        this.length++;
    }
    /**
     * add at tail in O(1)
     */
    push(data) {
        const node = new LinkedListNode(data);
        if (!this.head) {
            this.head = node;
        }
        if (this.tail) {
            this.tail.next = node;
            node.prev = this.tail;
        }
        this.tail = node;
        this.length++;
    }
    insertBefore(node, data) {
        const newNode = new LinkedListNode(data);
        newNode.next = node;
        newNode.prev = node.prev;
        if (newNode.prev !== null) {
            newNode.prev.next = newNode;
        }
        newNode.next.prev = newNode;
        if (node == this.head) {
            this.head = newNode;
        }
        this.length++;
    }
    remove(data) {
        if (this.head === null || this.tail === null) {
            return;
        }
        let tempNode = this.head;
        if (data === this.head.data) {
            this.head = this.head.next;
        }
        if (data === this.tail.data) {
            this.tail = this.tail.prev;
        }
        while (tempNode.next !== null && tempNode.data !== data) {
            tempNode = tempNode.next;
        }
        if (tempNode.data === data) {
            if (tempNode.prev !== null)
                tempNode.prev.next = tempNode.next;
            if (tempNode.next !== null)
                tempNode.next.prev = tempNode.prev;
            this.length--;
        }
    }
    /**
     * Returns an iterator over the values
     */
    *values() {
        let current = this.head;
        while (current !== null) {
            yield current.data;
            current = current.next;
        }
    }
}
