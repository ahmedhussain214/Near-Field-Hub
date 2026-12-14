---
title: "Doppler Processing and the Range–Doppler Map"
description: "Measuring velocity from the phase change between pulses: the slow-time FFT, the range–Doppler map, velocity resolution and aliasing. Interactive demo with three targets."
---

# Doppler Processing and the Range–Doppler Map

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Doppler as a **phase ramp** across pulses
    - The **slow-time FFT** and the **range–Doppler map**
    - Velocity **resolution** $\lambda/(2T_\text{CPI})$ and **aliasing**

    **Assumes:** [Pulse Compression and the Matched Filter](pulse-compression.md).

---

## 1. One range bin, many pulses

After pulse compression, take one range bin and look at its complex value pulse after pulse (**slow time**). A target
moving at radial speed $v$ advances its phase by $4\pi v T_r/\lambda$ every pulse, so the sequence is a complex sinusoid
at the Doppler frequency $f_D = 2v/\lambda$. An FFT across the $M$ pulses of a coherent processing interval (CPI) turns it
into a peak, and doing that for every range bin gives the **range–Doppler map**.

Two things fall out:

- **Gain.** The $M$ pulses add coherently: $10\log_{10} M$ dB of SNR.
- **Separation.** Echoes in the same range bin but with different velocities land in different Doppler bins, including the
  target and the stationary clutter.

<div class="nf-demo" data-demo="rd-map"></div>

Things to try:

- **Velocity resolution.** It is $\lambda/(2T_\text{CPI})$ with $T_\text{CPI} = M/\text{PRF}$. Move target A towards B (+10 m/s): with 8 pulses they merge, with 128 they separate.
- **Aliasing.** Push A beyond $\lambda\,\text{PRF}/4$ (30 m/s at 4 kHz): it reappears on the other side of the map.
- **No window.** The peaks are sharper but their sidelobes (−13 dB) spread across the whole Doppler axis, where they can hide weak targets or let clutter leak in.

## 2. Limits

- **Range migration.** A fast target must stay in one range bin for the whole CPI, so $v\,T_\text{CPI} \ll \Delta R$.
- **Acceleration** smears the Doppler peak; very long CPIs need motion compensation.
- **Clutter** has its own Doppler spectrum. On a moving platform it is shifted and spread: see [Clutter and MTI](clutter-and-mti.md) and [STAP](stap.md).

??? note "The maths: the Doppler filter bank"
    With window $w_m$, the output of Doppler bin $k$ is

    $$
    Y_k = \sum_{m=0}^{M-1} w_m\, y_m\, e^{-j2\pi k m/K},\qquad f_k = \frac{k}{K}\,\text{PRF},
    $$

    a bank of $K$ narrowband filters. For a target at $f_D$ its gain pattern is the transform of the window, with a main
    lobe about $\text{PRF}/M$ wide (more with a window) and sidelobes set by the window.

## Further reading

- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014, ch. 5.
- C. Alabaster, *Pulse Doppler Radar*, SciTech, 2012.

---

:octicons-arrow-left-24: [Pulse Compression and the Matched Filter](pulse-compression.md) &nbsp;·&nbsp; [Clutter and MTI Filtering](clutter-and-mti.md) :octicons-arrow-right-24:
