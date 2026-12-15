---
title: "Path Loss and the Link Budget"
description: "Why received power falls with distance and frequency: the Friis equation, the log-distance model, shadowing, and a link budget you can play with."
---

# Path Loss and the Link Budget

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why power falls as **1/d²** in free space, and why higher frequencies lose more
    - The **log-distance** model with exponent n, and **log-normal shadowing**
    - How a **link budget** turns transmit power, antenna gains and noise into range
    - The **fade margin** needed for reliable coverage at the cell edge

    **Assumes:** [Noise, SNR and Eb/N0](noise-and-snr.md).

---

## 1. Power spreading over a sphere

An antenna radiating $P_t$ watts equally in all directions spreads that power over a sphere of area $4\pi d^2$. A receiving
antenna collects whatever falls on its **effective area** $A_e$. For an isotropic antenna that area is $\lambda^2/4\pi$, so

$$
\frac{P_r}{P_t} = \frac{A_e}{4\pi d^2} = \left(\frac{\lambda}{4\pi d}\right)^2 .
$$

This is free-space path loss (FSPL). Two things follow:

- **Every doubling of distance costs 6 dB** (20 log₁₀ 2).
- **Every doubling of frequency also costs 6 dB.** The air does not absorb more; the receiving antenna is smaller. At 28 GHz
  an isotropic antenna captures about 1/64 of what it captures at 3.5 GHz.

The second loss is recovered with **gain**. For a fixed physical aperture, gain grows as $1/\lambda^2$, so an array of fixed
size at 28 GHz holds 64 times more elements than at 3.5 GHz. That is why millimetre-wave systems use large arrays, and why
those arrays quickly become [large compared with the link distance](nf-channel-models.md) (Part 5).

## 2. Real environments: exponent and shadowing

Ground reflections, buildings and foliage change the slope. The **log-distance model** keeps free space up to a reference
distance $d_0$ (here 1 m) and then lets the loss grow with an exponent $n$:

| Environment | Typical exponent n |
|---|---|
| Free space | 2 |
| Urban cellular | 2.7 to 3.5 |
| Shadowed urban cellular | 3 to 5 |
| Inside a building, line of sight | 1.6 to 1.8 |
| Inside a building, obstructed | 4 to 6 |

Below 2 is possible: corridors guide the wave. On top of the average, two locations at the same distance differ because one
is behind a building and the other is not. This **shadowing** is close to Gaussian in dB (log-normal), with a standard
deviation $\sigma$ of typically 4 to 12 dB.

<div class="nf-demo" data-demo="c-pathloss"></div>

Things to try:

- **Defaults** (28 GHz, 30 dBm, 20 dBi of antenna gain, n = 3, σ = 6 dB): the median range is **331 m**. With
  shadowing, guaranteeing coverage at the edge 90 % of the time costs a 7.7 dB margin and the range drops to **184 m**.
- **Set n = 2 and σ = 0**: pure free space, and the samples sit on the line.
- **Lower the frequency to 3.5 GHz**: 18 dB less loss at every distance, and the range grows about four times at n = 3.
- **Raise the antenna gain by 10 dB**: at n = 3 this buys a factor 10^(10/30) ≈ 2.2 in range, but at n = 2 a factor 3.2.

## 3. The link budget

A link budget adds gains and subtracts losses in dB, from the transmitter to the detector:

| Item | Value |
|---|---|
| Transmit power $P_t$ | 30 dBm |
| Transmit + receive antenna gain | + 20 dBi |
| Path loss at 200 m (28 GHz, n = 3) | − 130.4 dB |
| Received power $P_r$ | − 80.4 dBm |
| Noise in 100 MHz with a 7 dB noise figure | − 87 dBm |
| **SNR** | **6.6 dB** |
| Shadowing margin for 90 % (σ = 6 dB) | − 7.7 dB |

The last line says this link is short of margin: at 200 m, about one location in ten at the edge falls below the noise. The
noise side of the budget is explained in [Noise, SNR and Eb/N0](noise-and-snr.md).

At millimetre waves, a few effects add to the table: oxygen absorption around 60 GHz (about 15 dB per km), rain at long range,
and the loss of a human body or a wall, often 10 to 40 dB. They are why 28 GHz links rely on line of sight or strong
reflections.

??? note "The maths: Friis, log-distance and the fade margin"
    The **Friis equation** with antenna gains $G_t$, $G_r$:

    $$
    P_r = P_t\,G_t\,G_r\left(\frac{\lambda}{4\pi d}\right)^2,\qquad
    \mathrm{FSPL}(d)\,[\mathrm{dB}] = 20\log_{10}\frac{4\pi d}{\lambda}.
    $$

    It holds in the far field of both antennas ($d \gtrsim 2D^2/\lambda$); closer in, see the near-field posts.

    The **log-distance model with shadowing**:

    $$
    \mathrm{PL}(d)\,[\mathrm{dB}] = \mathrm{FSPL}(d_0) + 10\,n\log_{10}\frac{d}{d_0} + X_\sigma,\qquad X_\sigma\sim\mathcal N(0,\sigma^2).
    $$

    The received power is $P_r = P_t + G_t + G_r - \mathrm{PL}(d)$ in dBm. To be above a sensitivity $P_{\min}$ with probability
    $p$, the median power must exceed it by the **fade margin**

    $$
    M = \sigma\,Q^{-1}(1-p),\qquad Q^{-1}(0.1) = 1.28,\quad Q^{-1}(0.05) = 1.64 .
    $$

    Solving $P_t + G_t + G_r - \mathrm{FSPL}(d_0) - 10n\log_{10}(d/d_0) = P_{\min} + M$ for $d$ gives the range,
    $d = d_0\,10^{(P_t + G_t + G_r - \mathrm{FSPL}(d_0) - P_{\min} - M)/(10n)}$.

## Further reading

- H. T. Friis, "A note on a simple transmission formula," *Proc. IRE*, vol. 34, no. 5, 1946.
- T. S. Rappaport, *Wireless Communications: Principles and Practice*, 2nd ed., Prentice Hall, 2002, ch. 4.
- A. Goldsmith, *Wireless Communications*, Cambridge University Press, 2005, ch. 2.
- 3GPP TR 38.901, *Study on channel model for frequencies from 0.5 to 100 GHz*.

---

:octicons-arrow-left-24: [Channel Estimation and Equalization](channel-estimation-equalization.md) &nbsp;·&nbsp; [Rayleigh and Rician Fading](rayleigh-rician-fading.md) :octicons-arrow-right-24:
