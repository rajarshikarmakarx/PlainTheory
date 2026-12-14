---
title: "CPU Scheduling & Fairness"
module: "Scheduling & Concurrency"
order: 3
level: "Intermediate"
publishedAt: "2026-11-28"
updatedAt: "2026-12-14"
summary: "Turnaround time, response time, MLFQ, and proportional-share scheduling behind Linux CFS and EEVDF."
draft: true
---
Once the OS can multiplex processes onto a CPU via traps and context switches, a policy question remains: **which runnable task should run next, and for how long?**

## Core Scheduling Metrics

Every scheduler trades off two fundamentally competing goals:

- **Turnaround Time** (batch throughput):
  $$T_{\text{turnaround}} = T_{\text{completion}} - T_{\text{arrival}}$$
- **Response Time** (interactive snappiness):
  $$T_{\text{response}} = T_{\text{first\_run}} - T_{\text{arrival}}$$

Shortest Job First (SJF) minimizes average turnaround time, while Round-Robin (RR) with small time slices improves response time at the expense of higher turnaround and context-switch overhead.

## Multi-Level Feedback Queue (MLFQ)

Real kernels don't know a job's future execution time in advance. **MLFQ** learns job behavior dynamically using multiple priority queues:

1. New jobs enter at the highest priority queue (fast interactive response).
2. If a job consumes its full time allotment at level $k$, it drops to level $k + 1$ (CPU-bound jobs sink).
3. If a job yields before its slice ends (e.g., waiting for keyboard or network I/O), it keeps its priority.
4. Periodically (every $S$ milliseconds), all jobs are boosted back to the top queue to prevent **starvation**.

## Proportional Share & Virtual Runtime

Instead of fixed time slices, **Completely Fair Scheduling (CFS)** and **EEVDF** track each task's **virtual runtime** (`vruntime`). Lower-weight (`nice`) tasks accumulate `vruntime` faster than higher-weight tasks:

$$
\Delta v_i = \Delta t \cdot \frac{w_0}{w_i}
$$

where $w_0 = 1024$ is the weight for `nice = 0`. Always picking the runnable task with the smallest `vruntime` (stored in a red-black tree in $O(\log n)$) guarantees every task receives its proportional CPU share:

```cpp title="cfs_vruntime.cpp"
#include <cstdint>

struct Task {
  uint64_t vruntime;
  uint32_t weight;
};

void update_vruntime(Task& task, uint64_t delta_ns) {
  constexpr uint64_t NICE_0_WEIGHT = 1024;
  task.vruntime += (delta_ns * NICE_0_WEIGHT) / task.weight;
}
```

> **Key Takeaway:** EEVDF (Earliest Eligible Virtual Deadline First), introduced in Linux 6.6, extends virtual-runtime fairness by also tracking **latency-nice** deadlines so interactive audio/UI threads get bounded lag without ad-hoc heuristics.
