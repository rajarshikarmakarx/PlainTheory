---
title: "Dijkstra & Shortest Paths"
module: "Graph Algorithms"
order: 3
level: "Intermediate"
publishedAt: "2026-11-26"
updatedAt: "2026-12-14"
summary: "Edge relaxation invariants, why non-negative weights guarantee greedy optimality, and Bellman-Ford comparison."
draft: true
---
Given a weighted directed graph $G = (V, E)$ with weights $w: E \to \mathbb{R}$ and source $s$, the **single-source shortest path (SSSP)** problem computes $\delta(s, v)$ for all $v \in V$.

## Edge Relaxation Invariant

Maintain upper-bound estimates $d[v] \ge \delta(s, v)$ initialized to $d[s] = 0$ and $d[v] = \infty$ otherwise. Relaxing edge $(u, v)$ tightens:

$$
\text{if } d[u] + w(u, v) < d[v] \implies d[v] \leftarrow d[u] + w(u, v)
$$

## Why Dijkstra Requires $w(u, v) \ge 0$

Dijkstra greedily pops the unvisited vertex $u$ with minimum $d[u]$ and freezes $d[u] = \delta(s, u)$. This is valid **only** when every edge weight is non-negative: any alternative path to $u$ through another unvisited vertex $x$ must have $d[x] \ge d[u]$ plus non-negative remaining edges, so it can never be shorter.

> **Warning:** If even one edge has $w < 0$, freezing $u$ early can miss a cheaper detour via a negative edge later. Use **Bellman-Ford** ($O(|V|\,|E|)$) when negative weights or negative-cycle detection are required.

```cpp title="dijkstra.cpp"
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using Edge = std::pair<int, long long>; // (to, weight)

std::vector<long long> dijkstra(int n, int src, const std::vector<std::vector<Edge>>& adj) {
  constexpr long long INF = std::numeric_limits<long long>::max() / 4;
  std::vector<long long> dist(n, INF);
  using Node = std::pair<long long, int>;
  std::priority_queue<Node, std::vector<Node>, std::greater<Node>> pq;

  dist[src] = 0;
  pq.push({0, src});

  while (!pq.empty()) {
    auto [d, u] = pq.top();
    pq.pop();
    if (d != dist[u]) continue;
    for (const auto& [v, w] : adj[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        pq.push({dist[v], v});
      }
    }
  }
  return dist;
}
```

| Algorithm | Negative Weights | Time Complexity (Binary Heap) |
| --- | --- | --- |
| BFS | Unweighted only | $O(V + E)$ |
| Dijkstra | Not allowed | $O((V + E)\log V)$ |
| Bellman–Ford | Allowed + detects cycles | $O(V \cdot E)$ |
