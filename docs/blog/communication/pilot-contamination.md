---
title: "Pilot Contamination"
description: "What happens when neighbouring cells reuse the same pilots: a contaminated channel estimate, coherent interference, and a rate that stops growing with M."
---

# Pilot Contamination

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why pilots must be **reused** across cells
    - How reuse **contaminates** the channel estimate
    - Why the resulting interference does **not average out** with more antennas
    - The remedies

    **Assumes:** [TDD, Reciprocity and the Coherence Block](tdd-reciprocity.md), [Uplink Combining: MR, ZF and MMSE](uplink-combining.md).

---

## 1. Not enough pilots

A coherence block of a few hundred samples allows only a few hundred orthogonal pilots, and every user in the network needs one.
So neighbouring cells **reuse** the same pilot sequences. When user B in cell B sends the same pilot as user A in cell A, base
station A receives both and estimates

$$
\hat{\mathbf h}_A = \mathbf h_A + \sqrt{\beta}\,\mathbf h_B + \text{noise},
$$

with β the gain from user B to base station A relative to user A's.

## 2. Coherent interference

Combining with $\hat{\mathbf h}_A$ points the receive beam partly at user B. Noise and the interference from users with
*different* pilots average out as M grows (their contributions add incoherently, as $\sqrt M$, while the signal adds as M).
User B's contribution does not: the combiner is coherently matched to it, so it grows as fast as the wanted signal.

<div class="nf-demo" data-demo="c-pilotc"></div>

Things to try:

- **At M = 64, β = −6 dB**: orthogonal pilots give 4.79 bit/s/Hz, the shared pilot 3.38.
- **Follow the red curve to 1024 antennas**: it flattens at $\log_2(1 + 1/\beta^2)$ = 4.07 bit/s/Hz while the blue keeps rising.
- **β = 0 dB** (user B as strong as user A, at the cell edge): the shared-pilot rate is stuck at 1 bit/s/Hz forever.

## 3. Remedies

| Remedy | Idea |
|---|---|
| **Pilot reuse factor** > 1 | neighbouring cells use different pilot groups; costs more pilot overhead |
| **Pilot assignment** | give the same pilot to users that are far apart or weak at each other's base station |
| **MMSE estimation with spatial correlation** | users with different directions or covariance matrices can be separated even with the same pilot |
| **Multi-cell MMSE processing** | combining that also suppresses the contaminating users |

The last two are why pilot contamination is no longer considered a fundamental limit: with spatially correlated channels and
multi-cell MMSE processing, capacity keeps growing with M (Björnson, Hoydis and Sanguinetti, 2018). With the i.i.d. channels
and MR processing of the demo, the saturation is real.

??? note "The maths: the limit"
    With MR combining $\mathbf v = \hat{\mathbf h}_A$, the law of large numbers gives $\frac1M\mathbf v^H\mathbf h_A \to 1$ and
    $\frac1M\mathbf v^H\mathbf h_B \to \sqrt\beta$. The uplink signal is $p|\mathbf v^H\mathbf h_A|^2 \approx pM^2$, the interference
    from user B's data (received with gain β) is $p\beta|\mathbf v^H\mathbf h_B|^2 \approx p\beta^2M^2$, and everything else grows
    only as M. Hence

    $$
    \mathrm{SINR} \xrightarrow{M\to\infty} \frac{1}{\beta^2}.
    $$

## Further reading

- T. L. Marzetta, "Noncooperative cellular wireless with unlimited numbers of base station antennas," *IEEE Trans. Wireless Commun.*, vol. 9, no. 11, 2010.
- J. Jose, A. Ashikhmin, T. L. Marzetta and S. Vishwanath, "Pilot contamination and precoding in multi-cell TDD systems," *IEEE Trans. Wireless Commun.*, vol. 10, no. 8, 2011.
- E. Björnson, J. Hoydis and L. Sanguinetti, "Massive MIMO has unlimited capacity," *IEEE Trans. Wireless Commun.*, vol. 17, no. 1, 2018.

---

:octicons-arrow-left-24: [Types of Precoders: Linear, Nonlinear and Hybrid](precoder-types.md) &nbsp;·&nbsp; [Spectral Efficiency and Power Scaling Laws](massive-mimo-scaling.md) :octicons-arrow-right-24:
