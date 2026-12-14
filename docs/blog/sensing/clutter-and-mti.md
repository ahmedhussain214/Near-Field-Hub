---
title: "Clutter and MTI Filtering"
description: "Echoes from the ground, sea and weather; pulse cancellers, blind speeds, staggered PRF, and what changes when the radar itself moves. Interactive canceller-response demo."
---

# Clutter and MTI Filtering

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - **Clutter**: what it is and what its Doppler spectrum looks like
    - **MTI cancellers** (two- and three-pulse) and the **improvement factor**
    - **Blind speeds**, **staggered PRF**, and clutter from a **moving platform**

    **Assumes:** [Doppler Processing and the Range–Doppler Map](doppler-processing.md).

---

## 1. Clutter

Clutter is every echo the radar does not want: the ground, buildings, the sea surface, rain. It is often thousands of times
stronger than a target. Its saving grace is that it barely moves, so for a stationary radar its Doppler spectrum is a
narrow hump around zero, spread only by wind (trees, waves) and the antenna scan.

**Moving target indication (MTI)** removes it with a high-pass filter across pulses. The simplest are the pulse cancellers:

- **Two-pulse:** $y_m = x_m - x_{m-1}$, response $|H(f)|^2 = 4\sin^2(\pi f T_r)$.
- **Three-pulse:** $y_m = x_m - 2x_{m-1} + x_{m-2}$, response $16\sin^4(\pi f T_r)$: a wider, deeper notch.

<div class="nf-demo" data-demo="mti"></div>

Things to try:

- **Two versus three pulses.** The three-pulse notch attenuates the clutter hump much more, at the cost of a wider notch that also hits slow targets.
- **Blind speeds.** A target at a multiple of $\lambda\,\text{PRF}/2$ (45 m/s at 3 kHz) changes phase by exactly $2\pi$ between pulses and is cancelled like clutter.
- **Staggered PRF.** Alternating two pulse intervals moves the first true blind speed far out.
- **Moving platform.** Move the clutter centre to 15 m/s: the notch at zero misses it. Airborne radars first shift the clutter back to zero Doppler (clutter centring, historically called TACCAR) and then cancel it.

## 2. From MTI to Doppler processing and STAP

An MTI canceller is a fixed, short filter. A Doppler filter bank ([previous post](doppler-processing.md)) is a better
version: clutter falls in the low-Doppler bins, which are simply ignored, and every other bin is a matched filter for one velocity.

On an aircraft, clutter is much harder: every direction on the ground has a different Doppler shift, so clutter covers a
wide Doppler band, and slow ground targets hide inside it. Separating them needs space and time together:
[STAP](stap.md).

??? note "The maths: improvement factor"
    The improvement factor is the gain in signal-to-clutter ratio, averaged over all target velocities:

    $$
    I = \frac{(S/C)_\text{out}}{(S/C)_\text{in}} = \frac{\overline{|H(f)|^2}}{\int S_c(f)\,|H(f)|^2\,\mathrm df \,\big/ \int S_c(f)\,\mathrm df},
    $$

    the clutter attenuation multiplied by the average gain of the filter. For a Gaussian clutter spectrum of standard
    deviation $\sigma_f \ll \text{PRF}$, a two-pulse canceller gives $I \approx \text{PRF}^2/(2\pi^2\sigma_f^2)$, and a
    three-pulse canceller gives about the square of that ratio, up to a constant.

## Further reading

- M. I. Skolnik, *Introduction to Radar Systems*, 3rd ed., McGraw-Hill, 2001, ch. 3.
- G. W. Stimson, *Introduction to Airborne Radar*, 2nd ed., SciTech, 1998.

---

:octicons-arrow-left-24: [Doppler Processing and the Range–Doppler Map](doppler-processing.md) &nbsp;·&nbsp; [CFAR Detection](cfar-detection.md) :octicons-arrow-right-24:
