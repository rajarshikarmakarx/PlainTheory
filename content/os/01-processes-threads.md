---
title: "Processes & Threads"
module: "Process Abstractions"
order: 1
level: "Core"
publishedAt: "2026-11-15"
updatedAt: "2026-12-14"
summary: "How the OS virtualizes the CPU using process control blocks, context switches, and lightweight execution threads."
draft: true
---
An **operating system** turns a single physical CPU (or a small number of cores) into the illusion of hundreds of independent machines running simultaneously. The fundamental unit of this virtualization is the **process**.

> **First Principle:** A process is a *running program* paired with its own private machine state — registers, address space, open file descriptors, and kernel metadata.

## Process vs. Program

A compiled binary sitting on disk (e.g., an ELF executable) is passive bytes. Once loaded into memory by the kernel's `exec` path, the OS allocates a **Process Control Block (PCB)** and creates an active execution context.

| Dimension | Process | Thread |
| --- | --- | --- |
| Address Space | Isolated (own page table) | Shared with sibling threads |
| Registers & Stack | Private per process | Private per thread |
| Creation Overhead | Heavy (`fork` + page table copy/CoW) | Lightweight (new stack + TCB) |
| Communication | IPC (pipes, sockets, shared memory) | Direct memory reads/writes |
| Fault Isolation | Crash stays contained | Segfault tears down entire process |

## Process State Lifecycle

Every active process transitions across kernel scheduling queues as it waits for CPU time or blocking I/O:

```mermaid
flowchart LR
  New(["New"]) -->|"admitted"| Ready["Ready Queue"]
  Ready -->|"scheduler dispatch"| Running["Running (CPU)"]
  Running -->|"timer interrupt"| Ready
  Running -->|"I/O or wait()"| Blocked["Blocked / Waiting"]
  Blocked -->|"I/O complete"| Ready
  Running -->|"exit()"| Terminated(["Terminated"])
```

## Limited Direct Execution & Traps

If the OS only ran user code in software simulation, programs would crawl. Instead, modern CPUs execute user instructions **directly on bare metal** in unprivileged **User Mode** (`Ring 3` on x86, `EL0` on ARM64).

When a process needs disk I/O, allocates heap memory, or exhausts its timer slice, hardware forces a **trap** into **Kernel Mode**:

1. Hardware saves the user `PC`, stack pointer, and status flags onto the kernel stack.
2. Hardware switches privilege bits and jumps to the kernel's trap vector table.
3. The kernel services the syscall or interrupt and runs `iret` / `eret` to return.

### Context Switching Cost

During a context switch from process $A$ to process $B$, the kernel saves $A$'s general-purpose registers into $A$'s PCB and restores $B$'s registers. Beyond the direct cycle cost $C_{\text{save/restore}}$, switching address spaces flushes or tags TLB entries and pollutes L1/L2 caches:

$$
T_{\text{effective}} = T_{\text{quantum}} - (C_{\text{trap}} + C_{\text{cache\_cold}})
$$

If the scheduling quantum $T_{\text{quantum}}$ is too small, CPU utilization $\eta$ drops sharply:

$$
\eta = \frac{T_{\text{quantum}}}{T_{\text{quantum}} + T_{\text{switch}}}
$$

## Creating Processes with `fork()` and `exec()`

On POSIX systems, process creation is split into two orthogonal primitives so the shell can wire up redirections and pipes between cloning and loading:

```c title="fork_exec.c"
#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
  pid_t pid = fork();
  if (pid < 0) {
    perror("fork");
    return 1;
  }

  if (pid == 0) {
    char *argv[] = {"ls", "-la", NULL};
    execvp(argv[0], argv);
    perror("execvp");
    return 1;
  }

  int status = 0;
  waitpid(pid, &status, 0);
  return 0;
}
```

### Copy-on-Write (CoW)

Naively copying every physical page during `fork()` would make spawning a tiny helper from a 4 GB parent process prohibitively slow. Instead, the kernel marks both parent and child page-table entries as **read-only** and increments reference counts. Only when either process attempts a write does a page fault copy that single 4 KB page.

## User-Level vs. Kernel-Level Threads

Threads share the process heap and open file descriptors while maintaining separate instruction pointers and call stacks.

- **1:1 Model (Linux NPTL / `pthread`)**: Every user thread maps to a kernel schedulable task (`clone()`). True multicore parallelism, kernel handles blocking I/O cleanly.
- **M:N Model (Go runtime goroutines)**: $M$ lightweight user tasks are multiplexed onto $N$ OS threads, keeping task-switch overhead in user space at tens of nanoseconds.
