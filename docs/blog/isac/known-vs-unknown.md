---
title: "Known Channel or Known Data: Two Water-Fillings"
description: "Communication knows the channel and learns the data; sensing knows the data and learns the channel. Both optimal power allocations are water-filling, over different gains."
---

# Known Channel or Known Data: Two Water-Fillings

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - The **duality**: y = Hx + n, read for x (comm) or for H (sensing)
    - Sensing **mutual information** and Bell's radar water-filling
    - Weighted ISAC allocation and the **Pareto front** above time sharing

    **Assumes:** [Deterministic Versus Random Waveforms](deterministic-vs-random.md), [MIMO: The SVD and Water-Filling](../communication/mimo-svd-waterfilling.md).

---

## 1. One equation, read two ways

On subcarrier k, $y_k = h_kx_k + n_k$.

- **Communication:** the receiver knows $h_k$ (from pilots) and wants $x_k$. The information it gets is
  $\log_2(1 + p_k|h_k|^2/\sigma^2)$.
- **Sensing:** the radar knows $x_k$ and wants $h_k$, the target's frequency response, which it models as random with power
  $\sigma_k^2$ (its *spectral variance*). The information it gets about the target is $\log_2(1 + p_k\sigma_k^2/\sigma^2)$.

The formulas are identical; only the gain differs. So both power allocations are water-filling, communication over the
**channel** gains $|h_k|^2$, sensing over the **target** gains $\sigma_k^2$ (Bell, 1993). They agree only if the channel happens
to be strong exactly where the target reflects strongly.

<div class="nf-demo" data-demo="i-twowf"></div>

Things to try (32 subcarriers, 0 dB):

- **w = 1 (communication only).** 33.0 bits of data per OFDM symbol, but only 20.0 bits about the target: power sits where the
  channel is good, and the target's resonances are starved.
- **w = 0 (sensing only).** 34.5 bits about the target, 21.3 bits of data.
- **w = 0.5.** 30.1 and 31.2 bits: each function keeps about 90 % of its maximum. The front bulges well above the dashed
  time-sharing line.
- **SNR 25 dB.** Every subcarrier gets power whatever the weight; the allocations converge and the trade-off shrinks. ISAC
  trade-offs are sharpest when power is scarce.

??? note "The maths: the weighted allocation"
    Maximise $w\sum_k\log(1 + p_ka_k) + (1-w)\sum_k\log(1 + p_kb_k)$ subject to $\sum_k p_k = P$, with
    $a_k = |h_k|^2/\sigma^2$, $b_k = \sigma_k^2/\sigma^2$. The objective is concave; the KKT condition on each subcarrier is

    $$
    \frac{w\,a_k}{1 + p_ka_k} + \frac{(1-w)\,b_k}{1 + p_kb_k} = \lambda \quad (p_k > 0),
    $$

    a decreasing function of $p_k$, so each $p_k$ follows by bisection and λ by a second bisection on the power budget. For
    w = 1 or 0 this reduces to classic water-filling $p_k = (1/\lambda - 1/a_k)^+$.

**Related:** [Power Allocation on Top of Zero Forcing](../communication/zf-power-allocation.md)

## Further reading

- M. R. Bell, "Information theory and radar waveform design," *IEEE Trans. Inf. Theory*, vol. 39, no. 5, 1993.
- A. Liu et al., "A survey on fundamental limits of integrated sensing and communication," *IEEE Commun. Surveys Tuts.*, vol. 24, no. 2, 2022.
- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.

---

:octicons-arrow-left-24: [Deterministic Versus Random Waveforms](deterministic-vs-random.md) &nbsp;·&nbsp; [One Beam, Two Jobs: Pointing at Users, Illuminating Targets](isac-beamforming.md) :octicons-arrow-right-24:
