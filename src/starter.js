// The deck a first visit starts with.
export const STARTER = [
  ['Time to look up a key in a hash map, on average and in the worst case?', 'O(1) on average. O(n) in the worst case, when many keys land in the same bucket.'],
  ['Why is binary search O(log n)?', 'Each comparison throws away half of what is left, and you can only halve n about log2(n) times before one item remains.'],
  ['Stack or queue: which one does breadth-first search use?', 'A queue. First in, first out visits nodes level by level. Swap it for a stack and you get depth-first search.'],
  ['What makes a sort "stable"?', 'Items that compare equal keep the order they came in. Merge sort is stable. Quicksort usually is not.'],
  ['Array or linked list: which is faster to insert at the front?', 'Linked list, O(1). An array has to shift every element along, O(n).'],
  ['What does a database index cost you?', 'Slower writes and more disk, because every insert and update has to keep the index in order too.'],
  ['Process or thread: which one has its own memory?', 'A process. Threads inside one process share its memory, which is why they need locks.'],
  ['What is a race condition?', 'A bug where the result depends on which of two things happens to run first.'],
  ['PUT or POST: which is safe to send twice?', 'PUT. Sending it twice leaves the same result (idempotent). Two POSTs can create two records.'],
  ['What does TCP give you that UDP does not?', 'Delivery in order, with lost packets sent again. UDP just sends and does not check.'],
  ['Worst case for quicksort, and how it is avoided?', 'O(n²), when the pivot is always the smallest or largest item. Picking the pivot at random makes that very unlikely.'],
  ['What problem does memoization solve?', 'Solving the same subproblem over and over. Store each answer the first time and look it up after that.'],
];
