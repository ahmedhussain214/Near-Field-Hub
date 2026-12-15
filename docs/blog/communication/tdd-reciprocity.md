---
title: "TDD, Reciprocity and the Coherence Block"
description: "How a massive-MIMO base station learns hundreds of channels: uplink pilots, reciprocity in TDD, the coherence block τc = Bc·Tc, and why FDD struggles."
---

# TDD, Reciprocity and the Coherence Block

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **coherence block**: τc = Bc·Tc channel uses with a fixed channel
    - Why **uplink pilots + reciprocity** scale to any number of antennas
    - Why **FDD** needs pilots and feedback that grow with M
    - The pilot-overhead trade-off and the best number of users

    **Assumes:** [Flat or Selective, Slow or Fast: The Four Fading Regimes](fading-regimes.md), [MIMO Channel Models](mimo-channel-models.md).

---

## 1. Every antenna needs a channel estimate

A base station with M antennas serving K single-antenna users needs the M × K channel matrix $\mathbf H$, and it needs it
again every time the channel changes. From [the four regimes](fading-regimes.md), the channel is roughly constant over a
**coherence block** of

$$
\tau_c = B_c\,T_c \ \text{ channel uses (complex samples)},
$$

for example 667 kHz × 2.2 ms ≈ 1450 samples at 3.5 GHz, 60 km/h and a 300 ns delay spread. Everything (pilots, uplink data,
downlink data) must fit inside it.

## 2. Two ways to learn H

| | **TDD with reciprocity** | **FDD** |
|---|---|---|
| Who sends pilots | each user sends one uplink pilot | the base station sends one pilot per antenna |
| Pilot length | $\tau_p \ge K$ | $\tau_p \ge M$ |
| Feedback | none: the uplink and downlink share a band, so the channel is the same both ways | each user quantises and feeds back its M coefficients |
| Grows with M? | **no** | **yes** |

In TDD the uplink and downlink use the same frequency at different times, so the propagation channel is the same in both
directions (reciprocity). One pilot from a user is heard by all M antennas at once; the base station estimates all M
coefficients of that user, and uses them both to combine the uplink and to precode the downlink. Adding antennas costs no extra
pilot time. (Reciprocity holds for the over-the-air channel; the transmit and receive electronics differ and are calibrated
once.)

<div class="nf-demo" data-demo="c-tdd"></div>

Things to try:

- **Defaults**: τc ≈ 1449. Ten users cost 0.7 % of the block in pilots. An FDD system with 100 antennas would spend 7 % on
  downlink pilots alone, before any feedback.
- **The bottom curve** peaks at K = 36: more users multiply the rate, but each one adds a pilot.
- **300 km/h and a 3 µs delay spread**: τc drops to 27, pilots for ten users take 37 % of the block, and the best K falls to 10.
  High mobility is what limits how many users massive MIMO can serve.

??? note "The maths: the pre-log factor"
    With $\tau_p$ pilots per block, only $\tau_c - \tau_p$ samples carry data, so every spectral-efficiency expression is
    multiplied by the **pre-log factor**

    $$
    \left(1 - \frac{\tau_p}{\tau_c}\right).
    $$

    The demo uses $\tau_p = K$ and a zero-forcing rate with perfect estimates, $\mathrm{SE}(K) = \left(1 - \frac{K}{\tau_c}\right)
    K\log_2\!\left(1 + \rho\,\frac{M-K}{K}\right)$, with $\rho$ the SNR per antenna. With pilot-based estimates, the uplink
    MMSE estimate of $\mathbf h_k \sim \mathcal{CN}(\mathbf 0, \mathbf I_M)$ from $\tau_p$ pilot symbols at SNR $p$ has per-entry
    variance $\gamma = \frac{\tau_p p}{1 + \tau_p p}$, and the error variance is $1 - \gamma$.

## Further reading

- T. L. Marzetta, E. G. Larsson, H. Yang and H. Q. Ngo, *Fundamentals of Massive MIMO*, Cambridge University Press, 2016.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.
- E. Björnson, E. G. Larsson and T. L. Marzetta, "Massive MIMO: ten myths and one critical question," *IEEE Commun. Mag.*, vol. 54, no. 2, 2016.

---

:octicons-arrow-left-24: [Multiple Access: OFDMA, SDMA and NOMA](multiple-access.md) &nbsp;·&nbsp; [From Bits to Antennas: The Multi-User MIMO Signal Flow](mu-mimo-signal-flow.md) :octicons-arrow-right-24:
