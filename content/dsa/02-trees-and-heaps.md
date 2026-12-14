---
title: "Binary Heaps & Priority Queues"
module: "Hierarchical Structures"
order: 2
level: "Core"
publishedAt: "2026-11-19"
updatedAt: "2026-12-14"
summary: "Array-backed complete binary trees, O(log n) sift operations, and Floyd's O(n) heapify proof."
draft: true
---
A **binary min-heap** maintains two invariants: the tree is **complete** (every level full except possibly the last, filled left-to-right) and every parent satisfies $A[\text{parent}(i)] \le A[i]$.

## Implicit Array Indexing

Because completeness leaves zero gaps, a binary heap requires **no pointers** — just a contiguous array (0-indexed):

$$
\text{left}(i) = 2i + 1, \qquad \text{right}(i) = 2i + 2, \qquad \text{parent}(i) = \left\lfloor \frac{i - 1}{2} \right\rfloor
$$

Contiguous layout makes heaps dramatically more cache-friendly than pointer-linked trees.

## Why `build_heap` Runs in $O(n)$, Not $O(n \log n)$

Floyd's bottom-up `heapify` calls `sift_down` from index $\lfloor n/2 \rfloor - 1$ down to $0$. At height $h$, there are at most $\lceil n / 2^{h+1} \rceil$ nodes, each doing at most $h$ swaps:

$$
T(n) \le \sum_{h=0}^{\lfloor \log_2 n \rfloor} \frac{n}{2^{h+1}} \cdot h = \frac{n}{2} \sum_{h=0}^{\infty} \frac{h}{2^h} = \frac{n}{2} \cdot 2 = O(n)
$$

```python title="min_heap.py"
def sift_down(arr: list[int], n: int, i: int) -> None:
    while True:
        smallest = i
        left, right = 2 * i + 1, 2 * i + 2
        if left < n and arr[left] < arr[smallest]:
            smallest = left
        if right < n and arr[right] < arr[smallest]:
            smallest = right
        if smallest == i:
            break
        arr[i], arr[smallest] = arr[smallest], arr[i]
        i = smallest

def build_min_heap(arr: list[int]) -> None:
    n = len(arr)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(arr, n, i)
```
