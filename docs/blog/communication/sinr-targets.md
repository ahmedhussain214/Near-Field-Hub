---
title: "Meeting SINR Targets with Minimum Power"
description: "The one precoding problem with a clean optimal solution: minimise power subject to SINR targets, solved by a fixed-point iteration and uplink-downlink duality."
---

# Meeting SINR Targets with Minimum Power

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The problem: **every user gets SINR γ**, with the least total power
    - Solved exactly by **uplink-downlink duality** and a fixed-point power iteration
    - The optimal beams have the **MMSE form** (between MRT and ZF)
    - Max-min fairness by **bisection** on γ; serving 3 users with 2 antennas

    **Assumes:** [Power Allocation on Top of Zero Forcing](zf-power-allocation.md).

---

## 1. Turn the question around

Instead of "how many bits can I get with power P?", ask "what is the **least power** that gives every user an SINR of at least
γ?". This version is easier: it can be written as a convex (second-order cone) problem, so it has a guaranteed global optimum,
and there is a neat algorithm that finds it without a solver.

The trick is **uplink-downlink duality**: the least downlink power equals the least *uplink* power for the same targets in the
reversed (uplink) channel, and the same beams work in both. In the uplink every user's receive beam can be chosen independently
(the MMSE combiner), so the problem splits into a simple power iteration:

$$
q_k \leftarrow \frac{\gamma}{\mathbf h_k^H\big(\mathbf I + \sum_{j\ne k} q_j\mathbf h_j\mathbf h_j^H\big)^{-1}\mathbf h_k},\qquad
\mathbf u_k \propto \Big(\mathbf I + \sum_{j\ne k} q_j\mathbf h_j\mathbf h_j^H\Big)^{-1}\mathbf h_k .
$$

Iterate until $q$ stops changing (it converges whenever the targets are reachable), use $\mathbf u_k$ as downlink beam
directions, and solve a K × K linear system for the downlink powers.

<div class="nf-demo" data-demo="c-sinrt"></div>

Things to try:

- **3 users, 2 antennas, γ = 0 dB.** ZF cannot serve three users with two antennas at all. The optimal beams need 9.6 dB of
  power; MRT beams with the best power control need 13.5 dB. Within a 20 dB budget the best common SINR is +2.6 dB (optimal)
  against +0.5 dB (MRT).
- **Raise γ to 3 dB.** The optimal curve shoots up: near the edge of the feasible set each extra dB of SINR costs many dB of power.
- **2 users, γ = 10 dB.** Optimal 17.5 dB, ZF 17.8 dB, MRT infeasible: at high targets the optimum *becomes* ZF.
- **Watch the dashed beams** (left). At low γ they point at their own users (MRT-like); at high γ they turn away from the others
  (ZF-like). This is the MMSE structure.

## 2. Max-min fairness for free

The largest common SINR $\gamma^\star$ reachable with budget P is where the power curve crosses the budget line (right panel).
Because "is γ reachable within P?" is a yes/no question with the exact answer above, **bisection on γ** solves max-min fairness
optimally.

??? note "The maths: why duality works"
    The downlink problem $\min \sum_k\|\mathbf w_k\|^2$ s.t. $\mathrm{SINR}_k \ge \gamma_k$ can be rewritten with
    $\mathbf h_k^H\mathbf w_k$ real and positive as a second-order cone program, which is convex. Its Lagrange multipliers
    $\lambda_k$ turn out to be the uplink powers $q_k$ of the dual problem, so the optimal downlink beams are

    $$
    \mathbf w_k = \sqrt{p_k}\,\frac{(\sigma^2\mathbf I + \sum_j \lambda_j\mathbf h_j\mathbf h_j^H)^{-1}\mathbf h_k}{\|(\sigma^2\mathbf I + \sum_j \lambda_j\mathbf h_j\mathbf h_j^H)^{-1}\mathbf h_k\|},\qquad \sum_k\lambda_k = \sum_k p_k .
    $$

    With fixed directions $\mathbf u_k$, the downlink SINR equalities are linear in the powers:
    $(\mathbf I - \mathbf D\boldsymbol\Psi)\mathbf p = \sigma^2\mathbf D\mathbf 1$, with
    $D_{kk} = \gamma_k/|\mathbf h_k^H\mathbf u_k|^2$ and $\Psi_{kj} = |\mathbf h_k^H\mathbf u_j|^2$ for $j\ne k$; the targets are
    feasible exactly when the spectral radius of $\mathbf D\boldsymbol\Psi$ is below one. The uplink iteration is a standard
    interference function in Yates's sense, which guarantees convergence to the unique fixed point.

**Related:** [One Beam, Two Jobs: Pointing at Users, Illuminating Targets](../isac/isac-beamforming.md)

## Further reading

- F. Rashid-Farrokhi, K. J. R. Liu and L. Tassiulas, "Transmit beamforming and power control for cellular wireless systems," *IEEE J. Sel. Areas Commun.*, vol. 16, no. 8, 1998.
- M. Schubert and H. Boche, "Solution of the multiuser downlink beamforming problem with individual SINR constraints," *IEEE Trans. Veh. Technol.*, vol. 53, no. 1, 2004.
- A. Wiesel, Y. C. Eldar and S. Shamai, "Linear precoding via conic optimization for fixed MIMO receivers," *IEEE Trans. Signal Process.*, vol. 54, no. 1, 2006.
- R. D. Yates, "A framework for uplink power control in cellular radio systems," *IEEE J. Sel. Areas Commun.*, vol. 13, no. 7, 1995.
- E. Björnson, M. Bengtsson and B. Ottersten, "Optimal multiuser transmit beamforming: a difficult problem with a simple solution structure," *IEEE Signal Process. Mag.*, vol. 31, no. 4, 2014.

---

:octicons-arrow-left-24: [Power Allocation on Top of Zero Forcing](zf-power-allocation.md) &nbsp;·&nbsp; [WMMSE: Maximising the Sum Rate by Iteration](wmmse.md) :octicons-arrow-right-24:
