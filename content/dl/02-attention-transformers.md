---
title: "Scaled Dot-Product Attention"
module: "Sequence Architectures"
order: 2
level: "Advanced"
publishedAt: "2026-11-30"
updatedAt: "2026-12-14"
summary: "Query-Key-Value routing, why we divide by sqrt(d_k), causal masking, and multi-head projections."
draft: true
---
Unlike RNNs that compress sequence history through a fixed-size hidden vector $\mathbf{h}_t$, **self-attention** lets every token attend directly to every other token in $O(1)$ path length.

## Attention Equation

Given queries $\mathbf{Q} \in \mathbb{R}^{n \times d_k}$, keys $\mathbf{K} \in \mathbb{R}^{n \times d_k}$, and values $\mathbf{V} \in \mathbb{R}^{n \times d_v}$:

$$
\text{Attention}(\mathbf{Q}, \mathbf{K}, \mathbf{V}) = \text{softmax}\left(\frac{\mathbf{Q}\mathbf{K}^\top}{\sqrt{d_k}} + \mathbf{M}\right)\mathbf{V}
$$

where $\mathbf{M}_{ij} = -\infty$ for future tokens ($j > i$) in causal autoregressive models.

### Why Scale by $\sqrt{d_k}$?

Assume components $q_r, k_r$ are independent standard normal variables with mean $0$ and variance $1$. Their dot product $s = \sum_{r=1}^{d_k} q_r k_r$ has:

$$
\mathbb{E}[s] = 0, \qquad \text{Var}(s) = d_k
$$

For large $d_k$ (e.g. $d_k = 128$), unscaled dot products grow large in magnitude, pushing `softmax` into saturated regions where gradients vanish toward zero. Dividing by $\sqrt{d_k}$ restores unit variance:

$$
\text{Var}\left(\frac{s}{\sqrt{d_k}}\right) = 1
$$

## Multi-Head Attention (MHA)

A single attention matrix computes one convex combination per token. Splitting the model dimension $d_{\text{model}}$ into $h$ independent heads ($d_k = d_{\text{model}} / h$) allows different heads to specialize in syntax, long-range coreference, and positional offsets simultaneously:

```python title="attention.py"
import numpy as np

def scaled_dot_product_attention(Q: np.ndarray, K: np.ndarray, V: np.ndarray, causal: bool = True) -> np.ndarray:
    d_k = Q.shape[-1]
    scores = (Q @ K.T) / np.sqrt(d_k)
    if causal:
        n = Q.shape[0]
        mask = np.triu(np.ones((n, n), dtype=bool), k=1)
        scores = np.where(mask, -1e9, scores)
    weights = np.exp(scores - scores.max(axis=-1, keepdims=True))
    weights /= weights.sum(axis=-1, keepdims=True)
    return weights @ V
```

| Complexity Axis | Self-Attention | Recurrent Layer (RNN) |
| --- | --- | --- |
| Sequential Ops | $O(1)$ parallelizable | $O(n)$ sequential |
| Max Path Length | $O(1)$ direct edge | $O(n)$ hops |
| Compute per Layer | $O(n^2 \cdot d)$ | $O(n \cdot d^2)$ |
