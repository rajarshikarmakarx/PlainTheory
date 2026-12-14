---
title: "Virtual Memory & Paging"
module: "Memory Virtualization"
order: 2
level: "Core"
publishedAt: "2026-11-20"
updatedAt: "2026-12-14"
summary: "Address translation, multi-level page tables, TLB hit ratios, and page replacement fundamentals."
draft: true
---
Every pointer your C program dereferences is a **virtual address**, never a physical DRAM wire address. The **Memory Management Unit (MMU)** translates virtual addresses to physical frames on every instruction fetch and memory load.

> **First Principle:** Virtual memory provides three guarantees simultaneously: **isolation** between processes, an **illusion of contiguous memory**, and **overcommit** backed by disk swap.

## Address Translation Anatomy

Suppose a 32-bit virtual address space uses $4\text{ KB} = 2^{12}\text{ B}$ pages. Each virtual address $V$ splits into a **Virtual Page Number (VPN)** and an **offset**:

$$
V = (\underbrace{\text{VPN}}_{20\text{ bits}} \;\|\; \underbrace{\text{Offset}}_{12\text{ bits}})
$$

The MMU maps $\text{VPN} \mapsto \text{PFN}$ (Physical Frame Number) using the process's page table, then concatenates the unchanged 12-bit offset:

$$
P = (\text{PFN} \times 2^{12}) + \text{Offset}
$$

## Why Multi-Level Page Tables?

A flat linear page table for a 64-bit address space (even with 48-bit virtual addresses and 4 KB pages) would require $2^{36}$ entries. At 8 bytes per PTE, that is **512 GB per process** — completely impossible!

Instead, x86-64 uses a **4-level radix tree** (PML4 → PDPT → PD → PT), splitting the 36-bit VPN into four 9-bit indices ($9 + 9 + 9 + 9 + 12 = 48$ bits). Unmapped regions don't allocate child tables at all.

```c title="pte_flags.c"
#include <stdint.h>

#define PTE_PRESENT  (1ULL << 0)
#define PTE_WRITABLE (1ULL << 1)
#define PTE_USER     (1ULL << 2)
#define PTE_NX       (1ULL << 63)

static inline uint64_t pte_pfn(uint64_t pte) {
  return (pte & 0x000FFFFFFFFFF000ULL) >> 12;
}
```

## The Translation Lookaside Buffer (TLB)

Walking four levels of page tables on every memory access would turn 1 memory access into 5 DRAM accesses ($5\times$ slowdown). The **TLB** is a small, ultra-fast hardware associative cache sitting inside the MMU that caches recent $\text{VPN} \to \text{PFN}$ translations.

Let $h$ be the TLB hit rate, $T_{\text{TLB}}$ the TLB lookup latency, and $T_{\text{mem}}$ the DRAM access latency. For a 1-level page table, the Effective Access Time (EAT) is:

$$
\text{EAT} = h \cdot (T_{\text{TLB}} + T_{\text{mem}}) + (1 - h) \cdot (T_{\text{TLB}} + 2 T_{\text{mem}})
$$

With $h = 0.99$, $T_{\text{TLB}} = 1\text{ ns}$, and $T_{\text{mem}} = 80\text{ ns}$:

$$
\text{EAT} = 0.99(81) + 0.01(161) = 81.8\text{ ns}
$$

### Huge Pages & Working Sets

If a workload touches 256 MB randomly with 4 KB pages, it spans $65{,}536$ pages — far exceeding a typical 1,024-entry L2 TLB. Switching to **2 MB huge pages** drops the working set to 128 TLB entries, restoring $h \approx 1$.

## Page Faults & Replacement Policies

When the `PTE_PRESENT` bit is `0`, hardware raises a **Page Fault** (`#PF`):

| Fault Type | Cause | Kernel Action |
| --- | --- | --- |
| Minor Fault | Page in RAM (e.g., CoW or page cache), PTE unmapped | Wire PTE, flush TLB entry, resume |
| Major Fault | Page evicted to swap or file-backed mmap | Schedule disk read, block process |
| Segmentation Fault | Invalid address or permission violation | Deliver `SIGSEGV` to process |

When physical frames run low, kernels approximate **LRU (Least Recently Used)** using the **Clock (Second-Chance)** algorithm, scanning a circular list of frames and clearing `Accessed` bits before evicting cold pages.
