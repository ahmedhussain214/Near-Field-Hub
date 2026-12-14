---
title: "Pulse Shaping and the Nyquist Criterion"
description: "Why symbols are sent as smooth pulses, how raised-cosine pulses avoid inter-symbol interference with limited bandwidth, root-raised-cosine filters, roll-off, and the eye diagram. Interactive demo."
---

# Pulse Shaping and the Nyquist Criterion

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why a symbol is sent as a **pulse**, not a step
    - The **Nyquist criterion**: zero interference at the sampling instants
    - **Raised-cosine** pulses and the **roll-off** factor
    - Root raised cosine at both ends, and the **eye diagram**

    **Assumes:** [Symbol Mapping: From Bits to Constellation Points](symbol-mapping.md).

---

## 1. Band-limited and still clean

A symbol must occupy a finite **bandwidth**, so it cannot be a rectangular step (whose spectrum spreads forever). Squeezing the
spectrum stretches the pulse in time, so neighbouring pulses overlap. The trick is to let them overlap everywhere **except at
the sampling instants**: if every pulse is zero at all other symbols' sampling times, the receiver sees no **inter-symbol
interference (ISI)**. This is the **Nyquist criterion**.

The **raised-cosine** pulse satisfies it with bandwidth $(1+\alpha)/(2T)$: the **roll-off** $\alpha$ trades extra bandwidth
for faster decaying tails. In practice the raised cosine is split into two **root-raised-cosine** filters, one in the
transmitter and one in the receiver; the receiver half is then also the [matched filter](detection-and-ber.md).

<div class="nf-demo" data-demo="c-pulse"></div>

Things to try:

- **Raised cosine, α = 0.35.** The sum of pulses passes exactly through ±1 at every sampling dot, the eye is fully open, and the bandwidth is $0.68/T$.
- **Root raised cosine at the transmitter only.** The pulse is not Nyquist by itself: 32% ISI and the eye opening drops to 69%.
- **Root raised cosine at both ends.** The product is a raised cosine again; the ISI is gone (the 0.6% left comes from truncating the pulses).
- **Sinc.** The narrowest possible band, $1/(2T)$, but the eye is very thin horizontally: a small timing error lets the slowly decaying tails pile up.
- **Rectangular.** No ISI, but its spectrum has sidelobes far outside the band.

## 2. Reading the eye

The **eye diagram** overlays the received waveform in 2-symbol windows. The vertical opening at the centre is the noise margin;
the horizontal opening is the timing margin. ISI, noise and timing errors all close the eye.

| Roll-off α | Bandwidth | Where |
|---|---|---|
| 0.05–0.10 | 1.05–1.10 × 1/(2T) | DVB-S2X satellite |
| 0.22 | 1.22 × 1/(2T) | 3G (WCDMA) |
| 0.35 | 1.35 × 1/(2T) | DVB-S, many modems |

OFDM (Part 3) sidesteps this trade-off differently: it makes each subcarrier's symbol long and uses a cyclic prefix.

??? note "The maths: Nyquist criterion and raised cosine"
    A pulse $p(t)$ gives zero ISI at $t = mT$ if $p(mT) = \delta_m$, equivalently

    $$
    \sum_{k} P\!\left(f - \frac{k}{T}\right) = T \quad\text{for all } f .
    $$

    The raised cosine with roll-off $\alpha$ is

    $$
    p(t) = \mathrm{sinc}\!\left(\frac tT\right)\frac{\cos(\pi\alpha t/T)}{1 - (2\alpha t/T)^2},
    $$

    band-limited to $|f| \le (1+\alpha)/(2T)$. The root raised cosine $q(t)$ satisfies $q(t) * q(-t) = p(t)$; using $q$ at the
    transmitter and $q(-t)$ at the receiver gives both zero ISI and the matched-filter SNR.

## Further reading

- H. Nyquist, "Certain topics in telegraph transmission theory," *Trans. AIEE*, vol. 47, 1928.
- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008, ch. 9.
- ETSI EN 302 307-2, *DVB-S2X*, 2015 (roll-off factors).

---

:octicons-arrow-left-24: [Symbol Mapping: From Bits to Constellation Points](symbol-mapping.md) &nbsp;·&nbsp; [I/Q Modulation: From Baseband to the Carrier](iq-modulation.md) :octicons-arrow-right-24:
