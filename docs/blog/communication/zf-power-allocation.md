---
title: "Power Allocation on Top of Zero Forcing"
description: "ZF makes K independent pipes; then water-filling maximises the sum rate, equal SINR gives max-min fairness, and the rest lie between. Worked by hand."
---

# Power Allocation on Top of Zero Forcing

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - ZF turns K users into **K interference-free pipes** with gains g_k
    - **Water-filling**, equal power, proportional and max-min fairness, worked by hand
    - Why the sum-rate optimum can **switch weak users off**

    **Assumes:** [Precoding Metrics: Sum Rate, Fairness and Energy Efficiency](precoding-metrics.md), [MIMO: The SVD and Water-Filling](mimo-svd-waterfilling.md).

---

## 1. Pipes

Zero forcing removes all interference, so user k sees a single pipe with gain
$g_k = 1/[(\mathbf H^H\mathbf H)^{-1}]_{kk}$ and rate $\log_2(1 + p_k g_k)$. Only one decision is left: how to split the power
$\sum_k p_k = P$. That is the same problem as [water-filling over MIMO eigenmodes](mimo-svd-waterfilling.md), with users in
place of eigenmodes.

## 2. A worked example

Three users with $g = (2,\ 1,\ 0.25)$ and $P = 4$ (noise 1):

| Policy | Rule | Powers | Rates (b/s/Hz) | Sum |
|---|---|---|---|---|
| **Water-filling** | $p_k = (\mu - 1/g_k)^+$ | 2.25, 1.75, **0** | 2.46, 1.46, 0 | **3.92** |
| Equal power | $p_k = P/K$ | 1.33 each | 1.87, 1.22, 0.42 | 3.51 |
| **Max-min** | $p_k \propto 1/g_k$ (equal SINR) | 0.36, 0.73, 2.91 | 0.79 each | 2.37 |

Water-filling: the floors $1/g_k$ are 0.5, 1 and 4. Pour 4 units of water: with users 1 and 2 the level is
$\mu = (4 + 0.5 + 1)/2 = 2.75$, below user 3's floor of 4, so user 3 gets nothing. Max-min does the opposite: it spends 73 % of the
power on the weakest user to drag it up to everyone else's SINR (0.73), and the sum rate falls by 40 %.

<div class="nf-demo" data-demo="c-zfpa"></div>

Things to try:

- **Defaults (8 antennas, 4 users, 12 dB spread, 10 dB).** Water-filling 9.86 b/s/Hz but switches user 4 off; equal power 9.17;
  proportional fairness 8.47 with everyone served; max-min 4.04.
- **Spread 0 dB.** The users are statistically equal and all four policies nearly agree.
- **SNR 30 dB.** Water-filling tends to equal power: at high SNR the floors are negligible next to the water.
- **M = K = 4.** ZF has no spare antennas, some $g_k$ become tiny, and the policies diverge sharply.

??? note "The maths: KKT conditions"
    Sum rate: $\max \sum_k \log(1+p_kg_k)$ s.t. $\sum p_k = P$ gives $p_k = (\mu - 1/g_k)^+$, with μ set by the power budget.
    Max-min: all SINRs equal at t, so $p_k = t/g_k$ and $t = P/\sum_k g_k^{-1}$. Proportional fairness:
    $\max\sum_k \log\log(1+p_kg_k)$ is concave; the KKT condition
    $\dfrac{g_k}{(1+p_kg_k)\ln(1+p_kg_k)} = \nu$ has a solution for every user, so **no user is switched off**, and ν is found by
    bisection. Keeping the ZF directions and optimising only the powers is not jointly optimal: the next posts optimise the
    directions too.

**Related:** [Known Channel or Known Data: Two Water-Fillings](../isac/known-vs-unknown.md)

## Further reading

- T. Yoo and A. Goldsmith, "On the optimality of multiantenna broadcast scheduling using zero-forcing beamforming," *IEEE J. Sel. Areas Commun.*, vol. 24, no. 3, 2006.
- E. Björnson, M. Bengtsson and B. Ottersten, "Optimal multiuser transmit beamforming: a difficult problem with a simple solution structure," *IEEE Signal Process. Mag.*, vol. 31, no. 4, 2014.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.

---

:octicons-arrow-left-24: [Precoding Metrics: Sum Rate, Fairness and Energy Efficiency](precoding-metrics.md) &nbsp;·&nbsp; [Meeting SINR Targets with Minimum Power](sinr-targets.md) :octicons-arrow-right-24:
