---
title: "Precoding Metrics: Sum Rate, Fairness and Energy Efficiency"
description: "The rate region of two users and the points that sum rate, max-min fairness, proportional fairness and energy efficiency each pick."
---

# Precoding Metrics: Sum Rate, Fairness and Energy Efficiency

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **rate region** and its Pareto boundary: every precoder is a point in it
    - Five metrics: **sum rate, max-min, proportional fairness, Jain's index, energy efficiency**
    - Why each metric picks a different point, and when they agree
    - Other metrics: MSE, BER, outage, latency, SLNR

    **Assumes:** [The Price of Nulls: MRT, ZF and RZF as Users Get Closer](price-of-nulls.md).

---

## 1. Every precoder is a point

For two users, any choice of beams and power split gives a pair of rates $(R_1, R_2)$. Collect all pairs and you get the
**rate region**; its north-east edge is the **Pareto boundary**, where one user can gain only if the other loses. Every good
precoder sits on that edge. *Where* on the edge is not a technical question but a choice of **metric**.

| Metric | Maximise | Picks |
|---|---|---|
| Sum rate (spectral efficiency) | $R_1 + R_2$ | the point where the boundary touches a −45° line; often serves the strong user only |
| Max-min fairness | $\min_k R_k$ | the point on the 45° diagonal: everyone equal |
| Proportional fairness | $\sum_k \log R_k$ | in between; a 1 % gain for one user is worth a 1 % loss for another |
| Weighted sum rate | $\sum_k \mu_k R_k$ | any boundary point, by choosing the weights (schedulers use this) |
| Energy efficiency | $B\sum_k R_k\,/\,(P/\eta + P_c)$ | a *power level*, not a point: bits per joule |

**Jain's fairness index** $J = (\sum R_k)^2/(K\sum R_k^2)$ grades a point from $1/K$ (one user gets everything) to 1 (all equal);
it is a score, not something one usually maximises.

<div class="nf-demo" data-demo="c-metrics"></div>

Things to try (defaults: SNR 10 dB at 1 W, users 50° apart, user 2 is 6 dB weaker):

- **Sum rate serves user 1 alone**: 3.46 b/s/Hz, Jain 0.50. Max-min gives both 1.30 (sum 2.59, Jain 1.00). Proportional fairness
  gives 2.05 and 0.98: 88 % of the best sum rate while keeping user 2 alive.
- **Set user 2's gain to 0 dB.** The region becomes symmetric and the three fair-ish points move together.
- **Angle 90°.** Orthogonal users: the boundary bulges out to the corner and every metric is nearly satisfied at once. Metrics
  disagree most when users interfere.
- **ZF (×) and MRT (+)** lie *inside* the region: closed-form precoders are good, not optimal.
- **Energy efficiency.** With 2 W of circuit power, EE peaks near 29 dBm. Raise the circuit power to 10 W and the best power rises:
  if you pay a lot just to be on, you may as well transmit more.

## 2. Other metrics worth knowing

- **Sum MSE** of the symbol estimates: convex-friendly, and the key to [WMMSE](wmmse.md).
- **BER or outage probability** for a fixed modulation: what a reliability-critical link cares about.
- **SLNR** (signal-to-leakage-and-noise): judge each beam by the power it leaks to others, which decouples the users and gives a
  closed form.
- **Latency and queue length:** schedulers weigh rates by backlog, the weighted sum rate again with time-varying weights.
- **Per-antenna power, PAPR, EMF exposure:** constraints rather than objectives, but they change which precoder is best.

??? note "The maths: the five objectives"
    With $\mathrm{SINR}_k = |\mathbf h_k^H\mathbf w_k|^2 / (\sum_{j\ne k}|\mathbf h_k^H\mathbf w_j|^2 + \sigma^2)$ and
    $R_k = \log_2(1+\mathrm{SINR}_k)$, subject to $\sum_k\|\mathbf w_k\|^2 \le P$:

    $$
    \max \sum_k \mu_k R_k,\qquad \max \min_k \frac{R_k}{\mu_k},\qquad \max \sum_k \log R_k,\qquad
    \max_{P}\ \frac{B\sum_k R_k(P)}{P/\eta + P_c}.
    $$

    Max-min fairness is quasi-convex and solvable exactly by bisection over a common SINR target ([SINR targets](sinr-targets.md)).
    Weighted sum rate is NP-hard in general; [WMMSE](wmmse.md) finds good local optima. Energy efficiency is a fractional
    program: Dinkelbach's method turns it into a sequence of subtractive problems $\max\, B R(P) - \lambda(P/\eta + P_c)$.

**Related:** [Known Channel or Known Data: Two Water-Fillings](../isac/known-vs-unknown.md) · [Radar Versus Communication: 24 Ideas on Convergence, Divergence and Synergy](../isac/radar-vs-comm-ideas.md)

## Further reading

- E. Björnson, M. Bengtsson and B. Ottersten, "Optimal multiuser transmit beamforming: a difficult problem with a simple solution structure," *IEEE Signal Process. Mag.*, vol. 31, no. 4, 2014.
- E. A. Jorswieck, E. G. Larsson and D. Danev, "Complete characterization of the Pareto boundary for the MISO interference channel," *IEEE Trans. Signal Process.*, vol. 56, no. 10, 2008.
- R. Jain, D.-M. Chiu and W. Hawe, "A quantitative measure of fairness and discrimination for resource allocation in shared computer systems," DEC Research Report TR-301, 1984.
- H. Q. Ngo, E. G. Larsson and T. L. Marzetta, "Energy and spectral efficiency of very large multiuser MIMO systems," *IEEE Trans. Commun.*, vol. 61, no. 4, 2013.
- A. Zappone and E. Jorswieck, "Energy efficiency in wireless networks via fractional programming theory," *Found. Trends Commun. Inf. Theory*, vol. 11, no. 3–4, 2015.

---

:octicons-arrow-left-24: [The Price of Nulls: MRT, ZF and RZF as Users Get Closer](price-of-nulls.md) &nbsp;·&nbsp; [Power Allocation on Top of Zero Forcing](zf-power-allocation.md) :octicons-arrow-right-24:
