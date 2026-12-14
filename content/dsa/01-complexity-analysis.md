---
title: "Asymptotic Complexity & Recurrences"
module: "Asymptotic Foundations"
order: 1
level: "Foundational"
publishedAt: "2026-11-12"
updatedAt: "2026-12-14"
summary: "Formal Big-O, Big-Omega, Big-Theta bounds, amortized potential analysis, and the Master Theorem."
draft: true
---
Algorithm analysis abstracts away CPU clock speed and compiler quirks by counting dominant elementary operations as input size $n \to \infty$.

## Formal Asymptotic Bounds

Let $T(n)$ and $g(n)$ be non-negative functions:

- **Upper Bound ($O$)**: $T(n) \in O(g(n))$ iff $\exists c > 0, n_0$ such that $T(n) \le c \cdot g(n)$ for all $n \ge n_0$.
- **Lower Bound ($\Omega$)**: $T(n) \in \Omega(g(n))$ iff $\exists c > 0, n_0$ such that $T(n) \ge c \cdot g(n)$ for all $n \ge n_0$.
- **Tight Bound ($\Theta$)**: $T(n) \in \Theta(g(n))$ iff both $T(n) \in O(g(n))$ and $T(n) \in \Omega(g(n))$.

## The Master Theorem

Divide-and-conquer algorithms produce recurrences of the form:

$$
T(n) = a\,T\!\left(\frac{n}{b}\right) + f(n), \qquad a \ge 1,\; b > 1
$$

Compare $f(n)$ against the watershed function $n^{\log_b a}$:

| Case | Condition | Tight Bound | Example |
| --- | --- | --- | --- |
| Case 1 (Leaf-heavy) | $f(n) = O(n^{\log_b a - \varepsilon})$ | $\Theta(n^{\log_b a})$ | Binary tree traversal |
| Case 2 (Balanced) | $f(n) = \Theta(n^{\log_b a} \log^k n)$ | $\Theta(n^{\log_b a} \log^{k+1} n)$ | Merge Sort ($a=2,b=2$) |
| Case 3 (Root-heavy) | $f(n) = \Omega(n^{\log_b a + \varepsilon})$ + regularity | $\Theta(f(n))$ | Quickselect avg case |

## Amortized Analysis (Dynamic Arrays)

A dynamic array (`std::vector`) doubles its capacity $C$ whenever `size == capacity`. A single `push_back` may cost $\Theta(n)$ to copy elements, yet $n$ consecutive appends take only $\Theta(n)$ total time.

Using the **Potential Method** with $\Phi(D_i) = 2 \cdot \text{size}_i - \text{cap}_i \ge 0$:

$$
\hat{c}_i = c_i + \Phi(D_i) - \Phi(D_{i-1}) = 3 = O(1)
$$

```cpp title="amortized_push.cpp"
#include <vector>

// Doubling capacity guarantees O(1) amortized push_back
void append_many(std::vector<int>& arr, int n) {
  for (int i = 0; i < n; ++i) {
    arr.push_back(i);
  }
}
```
