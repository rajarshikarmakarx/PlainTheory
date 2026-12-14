---
title: "Gradient Descent & Conditioning"
module: "Optimization"
order: 2
level: "Intermediate"
publishedAt: "2026-11-24"
updatedAt: "2026-12-14"
summary: "Convexity, step-size bounds via Lipschitz smoothness, condition numbers, and momentum."
draft: true
---
When closed-form matrix inversion is $O(d^3)$ or the loss is non-linear (logistic loss, neural nets), iterative first-order optimization becomes essential.

## First-Order Update & Smoothness

Given a differentiable objective $f(\mathbf{w})$, **gradient descent** steps opposite the local steepest ascent direction:

$$
\mathbf{w}_{t+1} = \mathbf{w}_t - \eta \nabla f(\mathbf{w}_t)
$$

If $\nabla f$ is $L$-Lipschitz continuous — meaning $\|\nabla f(\mathbf{u}) - \nabla f(\mathbf{v})\|_2 \le L \|\mathbf{u} - \mathbf{v}\|_2$ — then choosing $\eta \le \frac{1}{L}$ guarantees monotonic descent:

$$
f(\mathbf{w}_{t+1}) \le f(\mathbf{w}_t) - \frac{1}{2L} \|\nabla f(\mathbf{w}_t)\|_2^2
$$

## Condition Number & Zig-Zagging

For a convex quadratic $f(\mathbf{w}) = \frac{1}{2}\mathbf{w}^\top \mathbf{H} \mathbf{w}$ with eigenvalues $\lambda_{\min} \le \dots \le \lambda_{\max}$, the **condition number** is:

$$
\kappa = \frac{\lambda_{\max}}{\lambda_{\min}}
$$

Gradient descent converges linearly at rate $\left(\frac{\kappa - 1}{\kappa + 1}\right)^2$. When $\kappa \gg 1$ (ill-conditioned elliptical contours), iterates oscillate across steep directions while creeping along shallow valleys.

### Feature Scaling & Momentum

1. **Standardization**: Centering features to zero mean and unit variance often shrinks $\kappa$ by orders of magnitude.
2. **Polyak Momentum**: Accumulating an exponentially weighted velocity $\mathbf{v}_t$ dampens high-frequency oscillations:

$$
\mathbf{v}_{t+1} = \beta \mathbf{v}_t + \nabla f(\mathbf{w}_t), \qquad \mathbf{w}_{t+1} = \mathbf{w}_t - \eta \mathbf{v}_{t+1}
$$

```python title="sgd_momentum.py"
import numpy as np

def step_momentum(w: np.ndarray, grad: np.ndarray, v: np.ndarray, lr: float = 0.01, beta: float = 0.9):
    v_next = beta * v + grad
    w_next = w - lr * v_next
    return w_next, v_next
```
