---
title: "Channel Hardening"
description: "Why a user served by a hundred antennas hardly sees fading: the effective gain ‖h‖²/M concentrates at its mean as 1/√M."
---

# Channel Hardening

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The effective gain after combining over M antennas: **‖h‖²/M**
    - Why its fluctuations shrink as **1/√M**
    - What hardening buys: **no downlink pilots**, no deep fades
    - When it fails: few paths, strong correlation, keyholes

    **Assumes:** [Diversity: Beating Fades with Independent Copies](diversity.md), [From Bits to Antennas: The Multi-User MIMO Signal Flow](mu-mimo-signal-flow.md).

---

## 1. Diversity, taken to the limit

[Diversity](diversity.md) showed that L independently fading branches rarely fade together. With M antennas and maximum-ratio
processing, the user's effective channel gain is the sum of M independent fading powers, divided by M:

$$
\frac{\|\mathbf h\|^2}{M} = \frac{1}{M}\sum_{m=1}^{M}|h_m|^2 \;\xrightarrow{M\to\infty}\; 1 .
$$

This is the law of large numbers. The mean stays 1, and the standard deviation falls as $1/\sqrt M$: the channel **hardens**.

<div class="nf-demo" data-demo="c-harden"></div>

Things to try:

- **M = 1**: the bars jump around wildly; the gain is below half its mean in 39 % of blocks.
- **M = 64**: standard deviation 0.125. Being 3 dB below the mean has a probability of about $4\times10^{-7}$: in practice it
  never happens.
- **M = 256**: the bars sit on the mean line, and the histogram is a narrow peak.

A worked example with numbers, fade margins and rates is in [Channel Hardening by Numbers](channel-hardening-numbers.md).

## 2. What hardening buys

- **No small-scale fading margin.** The link budget can use the mean gain.
- **No downlink pilots.** In the downlink, user k needs the effective gain $\mathbf h_k^H\mathbf w_k$ to decode. With hardening
  this is close to its average, which the user can learn slowly. This is why massive-MIMO analysis often assumes the user knows
  only the average of its effective gain.
- **Simpler scheduling.** Every user's rate is predictable, so frequency-domain scheduling gains (multi-user diversity,
  [Multiple Access](multiple-access.md)) mostly disappear.

## 3. When it fails

Hardening needs many independent contributions. It is weaker when the channel has **few paths** (a line-of-sight channel has
constant magnitude per antenna, so it is hard already, but sparse scattering with a few paths fades as a whole), with strong
**spatial correlation**, and in **keyhole** channels where all energy passes through one narrow opening. Measurements with real
arrays show hardening, but less than the i.i.d. model predicts.

??? note "The maths: the Gamma distribution and the hardening measure"
    For i.i.d. Rayleigh fading, $|h_m|^2$ are i.i.d. exponential with mean 1, so $\|\mathbf h\|^2/M \sim \mathrm{Gamma}(M, 1/M)$:

    $$
    \mathbb E\!\left[\frac{\|\mathbf h\|^2}{M}\right] = 1,\qquad
    \mathrm{Var}\!\left[\frac{\|\mathbf h\|^2}{M}\right] = \frac1M,\qquad
    P\!\left(\frac{\|\mathbf h\|^2}{M} < x\right) = 1 - e^{-Mx}\sum_{n=0}^{M-1}\frac{(Mx)^n}{n!}.
    $$

    For a correlated channel $\mathbf h \sim \mathcal{CN}(\mathbf 0, \mathbf R)$, the standard hardening measure is

    $$
    \frac{\mathrm{Var}\{\|\mathbf h\|^2\}}{(\mathbb E\{\|\mathbf h\|^2\})^2} = \frac{\mathrm{tr}(\mathbf R^2)}{\mathrm{tr}(\mathbf R)^2},
    $$

    which equals $1/M$ for $\mathbf R = \mathbf I$ and grows when the eigenvalues of $\mathbf R$ are spread.

## Further reading

- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.
- T. L. Marzetta, E. G. Larsson, H. Yang and H. Q. Ngo, *Fundamentals of Massive MIMO*, Cambridge University Press, 2016.
- S. Gunnarsson, J. Flordelis, L. Van der Perre and F. Tufvesson, "Channel hardening in massive MIMO: a measurement based analysis," *Proc. IEEE SPAWC*, 2018.
- E. Björnson, E. G. Larsson and T. L. Marzetta, "Massive MIMO: ten myths and one critical question," *IEEE Commun. Mag.*, vol. 54, no. 2, 2016.

---

:octicons-arrow-left-24: [From Bits to Antennas: The Multi-User MIMO Signal Flow](mu-mimo-signal-flow.md) &nbsp;·&nbsp; [Favorable Propagation](favorable-propagation.md) :octicons-arrow-right-24:
