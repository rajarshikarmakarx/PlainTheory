---
title: "Statistical Learning Foundations"
module: "Linear Models & Risk"
order: 1
level: "Foundational"
publishedAt: "2026-11-18"
updatedAt: "2026-12-14"
summary: "Empirical risk minimization, bias-variance decomposition, and closed-form ridge regression."
draft: true
---
Machine learning seeks a hypothesis $h \in \mathcal{H}$ that generalizes from finite training samples $\mathcal{D} = \{(\mathbf{x}_i, y_i)\}_{i=1}^n$ drawn i.i.d. from an unknown distribution $P(\mathbf{x}, y)$.

## Empirical Risk Minimization (ERM)

Because the true expected risk $R(h) = \mathbb{E}_{(\mathbf{x}, y) \sim P}[\ell(h(\mathbf{x}), y)]$ is inaccessible, we minimize the empirical average plus a complexity penalty $\Omega(h)$:

$$
\hat{R}_\lambda(h) = \frac{1}{n} \sum_{i=1}^n \ell\big(h(\mathbf{x}_i), y_i\big) + \lambda \Omega(h)
$$

For **Ridge Regression** ($\ell_2$-regularized least squares), $\ell(\hat{y}, y) = (\hat{y} - y)^2$ and $\Omega(\mathbf{w}) = \|\mathbf{w}\|_2^2$:

$$
\mathcal{L}(\mathbf{w}) = \frac{1}{n} \|\mathbf{X}\mathbf{w} - \mathbf{y}\|_2^2 + \lambda \|\mathbf{w}\|_2^2
$$

Setting $\nabla_{\mathbf{w}} \mathcal{L}(\mathbf{w}) = 0$ yields the closed-form normal equations:

$$
\mathbf{w}^* = (\mathbf{X}^\top \mathbf{X} + n\lambda \mathbf{I})^{-1} \mathbf{X}^\top \mathbf{y}
$$

Adding $n\lambda \mathbf{I}$ guarantees invertibility even when features are collinear ($d > n$).

## Bias–Variance Tradeoff

For squared loss under noise $y = f(\mathbf{x}) + \varepsilon$ with $\mathbb{E}[\varepsilon] = 0$ and $\text{Var}(\varepsilon) = \sigma^2$, the expected test error at $\mathbf{x}$ decomposes cleanly into three terms:

$$
\mathbb{E}_{\mathcal{D}}\big[(y - \hat{f}_{\mathcal{D}}(\mathbf{x}))^2\big] = \underbrace{\big(\text{Bias}[\hat{f}(\mathbf{x})]\big)^2}_{\text{underfitting}} + \underbrace{\text{Var}[\hat{f}(\mathbf{x})]}_{\text{overfitting}} + \underbrace{\sigma^2}_{\text{irreducible noise}}
$$

| Regime | Model Capacity | Bias | Variance | Regularization $\lambda$ |
| --- | --- | --- | --- | --- |
| Underfitting | Too constrained | High | Low | Too large |
| Sweet Spot | Matched to signal | Low | Low | Tuned via CV |
| Overfitting | Memorizing noise | Very Low | High | Too small |

## Implementation from Scratch

```python title="ridge_regression.py"
import numpy as np

def fit_ridge(X: np.ndarray, y: np.ndarray, lam: float = 1e-2) -> np.ndarray:
    n, d = X.shape
    gram = X.T @ X + (n * lam) * np.eye(d)
    return np.linalg.solve(gram, X.T @ y)
```

> **Numerical Note:** Always prefer `np.linalg.solve(A, b)` over `np.linalg.inv(A) @ b` — solving the linear system directly via Cholesky or LU avoids squaring the condition number error and is faster.
