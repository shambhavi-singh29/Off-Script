export const INTERVIEW_PROBLEMS = [
  {
    id: "lru-cache",
    title: "Design an LRU Cache",
    difficulty: "Medium",
    category: "Data Structures",
    durationMins: 35,
    prompt: `Design a data structure that follows the constraints of a Least Recently Used (LRU) cache.

Implement the LRUCache class:
- LRUCache(capacity): Initialize the LRU cache with positive size capacity.
- get(key): Return the value of the key if it exists, otherwise return -1.
- put(key, value): Update the value of the key if it exists. Otherwise, add the key-value pair. If the number of keys exceeds capacity, evict the least recently used key.

Target: Both get and put must run in O(1) average time complexity.`,
    examples: [
      "Input: capacity = 2 -> put(1, 1), put(2, 2), get(1) => 1, put(3, 3) [evicts 2], get(2) => -1"
    ],
    interviewerHints: [
      "Check if candidate clarifies thread-safety, capacity = 0, or duplicate keys.",
      "Optimal approach: HashMap + Doubly Linked List (or JS Map insertion order).",
      "Follow-up: How would you add TTL (time-to-live) expiry per key?"
    ],
    starterCode: {
      javascript: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  get(key) {
    // TODO: return value or -1 in O(1)
  }

  put(key, value) {
    // TODO: insert/update and evict least recently used in O(1)
  }
}

// Quick test
const lru = new LRUCache(2);
lru.put(1, 10);
lru.put(2, 20);
console.log("get(1):", lru.get(1)); // Expected: 10
lru.put(3, 30);
console.log("get(2):", lru.get(2)); // Expected: -1`,
      python: `class LRUCache:
    def __init__(self, capacity: int):
        self.capacity = capacity

    def get(self, key: int) -> int:
        # TODO: return value or -1 in O(1)
        pass

    def put(self, key: int, value: int) -> None:
        # TODO: insert/update and evict least recently used in O(1)
        pass`
    }
  },
  {
    id: "rate-limiter",
    title: "Sliding Window Rate Limiter",
    difficulty: "Medium",
    category: "System Design / Backend",
    durationMins: 30,
    prompt: `Build an in-memory API rate limiter that allows at most N requests per user within a rolling T-second window.

Implement:
- allowRequest(userId, timestampMs): Returns true if the request is allowed, false if the user has exceeded the limit in the last T seconds.`,
    examples: [
      "limit = 3, window = 10s -> requests at t=1s, 2s, 3s return true; t=4s returns false; t=12s returns true."
    ],
    interviewerHints: [
      "Watch for memory leaks: does the candidate prune expired timestamps?",
      "Ask about trade-offs between Fixed Window, Sliding Window Log, and Token Bucket.",
      "Follow-up: How would this scale across 5 stateless Node servers? (Redis + Lua script)."
    ],
    starterCode: {
      javascript: `class RateLimiter {
  constructor(maxRequests, windowMs) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
  }

  allowRequest(userId, timestampMs = Date.now()) {
    // TODO: prune old timestamps and enforce sliding window
  }
}

const limiter = new RateLimiter(3, 10000);
console.log(limiter.allowRequest("u1", 1000)); // true
console.log(limiter.allowRequest("u1", 2000)); // true
console.log(limiter.allowRequest("u1", 3000)); // true
console.log(limiter.allowRequest("u1", 4000)); // false
console.log(limiter.allowRequest("u1", 12000)); // true`,
      python: `class RateLimiter:
    def __init__(self, max_requests: int, window_ms: int):
        self.max_requests = max_requests
        self.window_ms = window_ms

    def allow_request(self, user_id: str, timestamp_ms: int) -> bool:
        # TODO: implement sliding window check
        pass`
    }
  },
  {
    id: "merge-intervals",
    title: "Merge Overlapping Intervals",
    difficulty: "Easy",
    category: "Algorithms",
    durationMins: 25,
    prompt: `Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the intervals in the input.`,
    examples: [
      "Input: [[1,3],[2,6],[8,10],[15,18]] -> Output: [[1,6],[8,10],[15,18]]",
      "Input: [[1,4],[4,5]] -> Output: [[1,5]]"
    ],
    interviewerHints: [
      "Verify edge cases: empty input, single interval, unsorted input, touching boundaries [1,4] & [4,5].",
      "Time complexity should be O(n log n) due to sorting; space O(n) for output."
    ],
    starterCode: {
      javascript: `function mergeIntervals(intervals) {
  // TODO: sort and merge overlapping intervals
}

console.log(mergeIntervals([[1, 3], [2, 6], [8, 10], [15, 18]]));
// Expected: [[1, 6], [8, 10], [15, 18]]`,
      python: `def merge_intervals(intervals):
    # TODO: sort and merge overlapping intervals
    pass`
    }
  }
];

export const DEFAULT_RUBRIC = [
  { id: "problem_solving", label: "Problem Solving & Approach", score: 0, max: 5, note: "" },
  { id: "code_quality", label: "Code Quality & Edge Cases", score: 0, max: 5, note: "" },
  { id: "complexity", label: "Time & Space Complexity", score: 0, max: 5, note: "" },
  { id: "communication", label: "Communication & Trade-offs", score: 0, max: 5, note: "" }
];