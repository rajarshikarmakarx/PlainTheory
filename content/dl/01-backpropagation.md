---
title: "Backpropagation & Autodiff"
module: "Neural Foundations"
order: 1
level: "Intermediate"
publishedAt: "2026-11-22"
updatedAt: "2026-12-14"
summary: "Reverse-mode automatic differentiation, vector-Jacobian products, and gradient flow through computational graphs."
draft: true
---
**Backpropagation** is not a mysterious neural heuristic — it is **reverse-mode automatic differentiation (AD)** applied to a scalar loss over a directed acyclic computational graph.

> **First Principle:** Forward-mode AD computes one column of the Jacobian per pass ($O(d)$ passes for $d$ parameters). Reverse-mode AD computes one row per pass — so for a scalar loss $\mathcal{L}: \mathbb{R}^d \to \mathbb{R}$, **one backward pass** gives all $d$ parameter gradients simultaneously.

## Chain Rule on Vector Nodes

Suppose an intermediate layer maps $\mathbf{z} = g(\mathbf{x}) \in \mathbb{R}^m$ from $\mathbf{x} \in \mathbb{R}^n$, feeding into scalar loss $\mathcal{L}$. Given the upstream gradient $\bar{\mathbf{z}} = \frac{\partial \mathcal{L}}{\partial \mathbf{z}} \in \mathbb{R}^m$, the downstream gradient is the **Vector–Jacobian Product (VJP)**:

$$
\bar{\mathbf{x}} = \left(\frac{\partial \mathbf{z}}{\partial \mathbf{x}}\right)^\top \bar{\mathbf{z}}
$$

Notice we never materialize the full $m \times n$ Jacobian matrix $\mathbf{J}$ in memory — each primitive operation implements its VJP directly.

### Linear Layer Gradients

For $\mathbf{Y} = \mathbf{X}\mathbf{W} + \mathbf{b}$ with $\mathbf{X} \in \mathbb{R}^{B \times d_{\text{in}}}$, $\mathbf{W} \in \mathbb{R}^{d_{\text{in}} \times d_{\text{out}}}$, and upstream $\bar{\mathbf{Y}}$:

$$
\bar{\mathbf{W}} = \mathbf{X}^\top \bar{\mathbf{Y}}, \qquad \bar{\mathbf{X}} = \bar{\mathbf{Y}} \mathbf{W}^\top, \qquad \bar{\mathbf{b}} = \sum_{b=1}^{B} \bar{\mathbf{Y}}_{b,:}
$$

## Minimal Autograd Engine

```python title="micro_autograd.py"
class Value:
    def __init__(self, data: float, children=()):
        self.data = float(data)
        self.grad = 0.0
        self._backward = lambda: None
        self._prev = set(children)

    def __mul__(self, other: "Value") -> "Value":
        out = Value(self.data * other.data, (self, other))

        def _backward():
            self.grad += other.data * out.grad
            other.grad += self.data * out.grad

        out._backward = _backward
        return out
```

## Vanishing Gradients & Residual Connections

In a $L$-layer network $\mathbf{h}_L = f_L \circ \dots \circ f_1(\mathbf{h}_0)$, the gradient multiplies $L$ local Jacobians. If singular values are consistently $< 1$, gradients decay exponentially; if $> 1$, they explode.

Adding a **residual skip connection** $\mathbf{h}_{l+1} = \mathbf{h}_l + F_l(\mathbf{h}_l)$ changes the local Jacobian to:

$$
\frac{\partial \mathbf{h}_{l+1}}{\partial \mathbf{h}_l} = \mathbf{I} + \frac{\partial F_l(\mathbf{h}_l)}{\partial \mathbf{h}_l}
$$

The identity matrix $\mathbf{I}$ creates an unobstructed gradient highway directly from the loss back to early layers.
