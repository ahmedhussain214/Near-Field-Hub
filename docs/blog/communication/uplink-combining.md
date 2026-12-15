---
title: "Uplink Combining: MR, ZF and MMSE"
description: "How the base station separates K users transmitting at once: maximum-ratio, zero-forcing and MMSE combining with estimated channels."
---

# Uplink Combining: MR, ZF and MMSE

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The uplink as a **K-user multiple-access channel** seen by M antennas
    - **MR**, **ZF** and **MMSE** combining vectors
    - Why MMSE is the best linear receiver
    - The effect of **imperfect channel estimates**

    **Assumes:** [Linear Precoding: MRT, ZF and RZF](linear-precoders.md), [TDD, Reciprocity and the Coherence Block](tdd-reciprocity.md).

---

## 1. The uplink mirror image

In the uplink, all K users transmit at once and the M antennas receive

$$
\mathbf y = \sum_{k=1}^{K}\mathbf h_k\,\sqrt{p}\,s_k + \mathbf n .
$$

To recover user k, the base station forms $\hat s_k = \mathbf v_k^H\mathbf y$ with a **combining vector** $\mathbf v_k$, the
uplink counterpart of a precoding beam. The same three choices appear:

| Combiner | $\mathbf V$ | Behaviour |
|---|---|---|
| **MR** | $\hat{\mathbf H}$ | maximises signal power; ignores interference |
| **ZF** | $\hat{\mathbf H}(\hat{\mathbf H}^H\hat{\mathbf H})^{-1}$ | removes interference; needs M ≥ K; amplifies noise when users are close |
| **MMSE** | $\hat{\mathbf H}(\hat{\mathbf H}^H\hat{\mathbf H} + c\,\mathbf I)^{-1}$ | maximises each user's SINR: the best linear receiver |

with $\hat{\mathbf H}$ the channel estimate and $c$ the noise-plus-estimation-error level.

<div class="nf-demo" data-demo="c-combine"></div>

Things to try (8 users, 0 dB):

- **At 64 antennas**: MR gives 3.15 bit/s/Hz per user, ZF and MMSE 4.88. With M = 8K, interference still matters at this SNR.
- **At M = 8 = K**: ZF collapses (the matrix to invert is badly conditioned) while MMSE degrades gracefully.
- **Perfect channel knowledge**: every curve rises a little. With 8 pilots at 0 dB, the estimates capture 89 % of the
  channel power ($\gamma$ = 0.89); the rest acts like extra interference.
- **Each doubling of M** adds about one bit per user on the MMSE curve once M ≫ K: the 3 dB array gain.

??? note "The maths: the MMSE combiner"
    The SINR of user k with combiner $\mathbf v_k$ is

    $$
    \mathrm{SINR}_k = \frac{p\,|\mathbf v_k^H\mathbf h_k|^2}{p\sum_{j\ne k}|\mathbf v_k^H\mathbf h_j|^2 + \|\mathbf v_k\|^2}.
    $$

    It is maximised by $\mathbf v_k \propto (\sum_j p\,\hat{\mathbf h}_j\hat{\mathbf h}_j^H + \mathbf C + \mathbf I)^{-1}\hat{\mathbf h}_k$
    (a generalised Rayleigh quotient), where $\mathbf C$ is the estimation-error covariance. For i.i.d. channels with error variance
    $1-\gamma$ per entry, $\mathbf C = pK(1-\gamma)\mathbf I$, and the matrix inversion lemma turns the M × M inverse into the K × K form
    above with $c = (1 + pK(1-\gamma))/p$.

## Further reading

- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.
- T. L. Marzetta, E. G. Larsson, H. Yang and H. Q. Ngo, *Fundamentals of Massive MIMO*, Cambridge University Press, 2016.
- J. Hoydis, S. ten Brink and M. Debbah, "Massive MIMO in the UL/DL of cellular networks: how many antennas do we need?," *IEEE J. Sel. Areas Commun.*, vol. 31, no. 2, 2013.

---

:octicons-arrow-left-24: [Linear Precoding: MRT, ZF and RZF](linear-precoders.md) &nbsp;·&nbsp; [Types of Precoders: Linear, Nonlinear and Hybrid](precoder-types.md) :octicons-arrow-right-24:
