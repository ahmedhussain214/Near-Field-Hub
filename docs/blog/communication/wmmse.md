---
title: "WMMSE: Maximising the Sum Rate by Iteration"
description: "Sum-rate maximisation is NP-hard, but rewriting rate as weighted MSE gives an iteration where every step is closed-form. Convergence, local optima and what it gains over RZF."
---

# WMMSE: Maximising the Sum Rate by Iteration

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why sum-rate maximisation is **hard** (non-convex, NP-hard)
    - The **rate–MSE identity** that makes it tractable
    - WMMSE: three closed-form updates, **monotone convergence** to a local optimum
    - A map of precoding problems and how each is solved

    **Assumes:** [Meeting SINR Targets with Minimum Power](sinr-targets.md).

---

## 1. From rate to weighted MSE

Maximising $\sum_k\log_2(1+\mathrm{SINR}_k)$ over the beams is non-convex and, in general, NP-hard. WMMSE side-steps the
difficulty with one identity: if user k estimates its symbol with the best scalar receiver $u_k$, the mean squared error is
$e_k = 1/(1+\mathrm{SINR}_k)$, so

$$
R_k = -\log_2 e_k^{\rm MMSE}.
$$

Introduce a weight $\omega_k$ per user and minimise $\sum_k(\omega_k e_k - \log\omega_k)$ instead. This new problem has the same
optimum, and it is easy in each block of variables with the others fixed:

1. **Receivers:** $u_k = \dfrac{\mathbf h_k^H\mathbf w_k}{\sum_j|\mathbf h_k^H\mathbf w_j|^2 + \sigma^2}$ (MMSE).
2. **Weights:** $\omega_k = 1/e_k = 1 + \mathrm{SINR}_k$.
3. **Beams:** $\mathbf w_k = \omega_k u_k^*\big(\sum_j\omega_j|u_j|^2\mathbf h_j\mathbf h_j^H + \mu\mathbf I\big)^{-1}\mathbf h_k$,
   with μ ≥ 0 chosen so the total power is P.

Each step can only lower the objective, so the sum rate **never decreases** and converges to a stationary point. Note the
beam update: an RZF-like matrix inverse, but with each user weighted by how well it is doing.

<div class="nf-demo" data-demo="c-wmmse"></div>

Things to try:

- **M = K = 4, 10 dB.** MRT 4.49, ZF 1.89, RZF 6.99 b/s/Hz; WMMSE reaches 8.98 in about ten iterations, **28 % above RZF**. It
  does so by switching one user off: with M = K, serving three users well beats serving four badly.
- **30 dB.** All good precoders converge: ZF 21.2, RZF 21.7, WMMSE 22.3 from RZF and 22.5 from MRT. Two starting points, two
  different local optima: WMMSE guarantees a stationary point, not the global optimum.
- **M = 8, K = 2.** Plenty of spare antennas; RZF is already almost optimal and WMMSE adds little.
- **K > M** (e.g. 6 users, 4 antennas). ZF is impossible; WMMSE quietly selects which users to serve.

## 2. A map of precoding problems

| Problem | Convex? | Standard solution |
|---|---|---|
| Min power s.t. SINR targets | yes (SOCP) | duality + fixed point ([previous post](sinr-targets.md)) |
| Max-min fairness | quasi-convex | bisection on the target |
| Power allocation with fixed ZF beams | yes | water-filling ([ZF power allocation](zf-power-allocation.md)) |
| (Weighted) sum rate | no, NP-hard | **WMMSE**, or branch-and-bound for the global optimum in small cases |
| Energy efficiency | no (fractional) | Dinkelbach + WMMSE or SCA |
| Proportional fairness | no | WMMSE with log-utility weights |

What all optimal solutions share is the structure of the [SINR-target post](sinr-targets.md):
$\mathbf w_k \propto (\sigma^2\mathbf I + \sum_j\lambda_j\mathbf h_j\mathbf h_j^H)^{-1}\mathbf h_k$ with some non-negative
$\lambda_j$. MRT (all λ = 0), RZF (all λ equal) and ZF (λ → ∞) are special cases, which is why RZF with good power allocation is so
often close to optimal.

??? note "The maths: the WMMSE equivalence"
    For the receiver $\hat s_k = u_k^* y_k$, the MSE is
    $e_k = |1 - u_k^*\mathbf h_k^H\mathbf w_k|^2 + \sum_{j\ne k}|u_k^*\mathbf h_k^H\mathbf w_j|^2 + \sigma^2|u_k|^2$.
    Shi et al. show that

    $$
    \max_{\mathbf W}\sum_k\mu_k R_k \;\Longleftrightarrow\; \min_{\mathbf W,\mathbf u,\boldsymbol\omega}\ \sum_k\mu_k(\omega_ke_k - \log\omega_k)
    \quad\text{s.t.}\ \sum_k\|\mathbf w_k\|^2\le P,
    $$

    in the sense that the global optima coincide and so do the stationary points. The minimisation over each block is convex
    (quadratic in **W**, closed form in **u** and **ω**), which yields the three updates above. Each iteration costs one M × M
    inverse per bisection step on μ.

**Related:** [Precoding Metrics: Sum Rate, Fairness and Energy Efficiency](precoding-metrics.md)

## Further reading

- Q. Shi, M. Razaviyayn, Z.-Q. Luo and C. He, "An iteratively weighted MMSE approach to distributed sum-utility maximization for a MIMO interfering broadcast channel," *IEEE Trans. Signal Process.*, vol. 59, no. 9, 2011.
- S. S. Christensen, R. Agarwal, E. de Carvalho and J. M. Cioffi, "Weighted sum-rate maximization using weighted MMSE for MIMO-BC beamforming design," *IEEE Trans. Wireless Commun.*, vol. 7, no. 12, 2008.
- E. Björnson, M. Bengtsson and B. Ottersten, "Optimal multiuser transmit beamforming: a difficult problem with a simple solution structure," *IEEE Signal Process. Mag.*, vol. 31, no. 4, 2014.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.

---

:octicons-arrow-left-24: [Meeting SINR Targets with Minimum Power](sinr-targets.md) &nbsp;·&nbsp; [Channel Hardening by Numbers](channel-hardening-numbers.md) :octicons-arrow-right-24:
