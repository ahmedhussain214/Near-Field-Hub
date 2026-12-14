---
title: "Vital-Sign Monitoring with Radar"
description: "Measuring breathing and heart rate without contact: chest displacement from the echo phase, static clutter removal, band-pass filtering, and the harmonics that fool the estimator. Interactive 60 GHz demo."
---

# Vital-Sign Monitoring with Radar

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Why a millimetre-wave radar can see **sub-millimetre** chest motion
    - The processing chain: **range bin → phase → displacement → spectrum**
    - Pitfalls: **breathing harmonics**, body motion and short windows

    **Assumes:** [Drone Detection and Parameter Estimation](drone-sensing.md).

---

## 1. Phase is displacement

Breathing moves the chest by several millimetres; each heartbeat adds a few tenths of a millimetre. A radar cannot
**resolve** that in range (3.75 cm at 4 GHz), but it does not need to: the **phase** of the echo in the chest's range bin
changes by

$$
\Delta\phi = \frac{4\pi}{\lambda}\,\Delta x,
$$

a full cycle per $\lambda/2$ (2.5 mm at 60 GHz). The processing is therefore:

1. **Range FFT** of each chirp ([FMCW](fmcw-radar.md)); pick the range bin of the person (and, with an array, the direction).
2. Track the **complex value** of that bin over time (here 20 frames per second). It traces an arc in the IQ plane.
3. **Remove static clutter.** Other reflections in the same bin add a constant offset; subtracting the arc's centre puts it back around the origin.
4. **Unwrap** the phase and convert it to displacement.
5. **Band-pass** and estimate: breathing in 0.1–0.6 Hz, heart in 0.8–2.5 Hz.

<div class="nf-demo" data-demo="vitals"></div>

Things to try:

- **Default.** Both rates are found. The heartbeat is about 16 times smaller than breathing, but at 60 GHz it is still a swing of ±36° of phase.
- **Breathing 24 /min, heart 72 /min.** Breathing is not a pure sine: its second harmonic (48 /min) falls inside the heart band and is stronger than the heartbeat, so the estimator locks onto it. Harmonic cancellation, longer windows or tracking the heart rate over time avoid this.
- **Observation time 8 s.** The frequency resolution coarsens to 7.5 /min: fine for a rough rate, too coarse to separate close peaks.
- **Heartbeat displacement 0.05 mm.** The heart peak sinks towards the noise and the breathing harmonics; this, not breathing, sets the sensitivity a vital-sign radar needs.

## 2. Beyond the demo

- **Random body motion** (shifting, talking) is far larger than the heartbeat and is the main practical limit. Arrays help by focusing on a small spot on the chest.
- **Several people.** Range and angle bins separate them; a near-field array can also separate people at the same angle but different distances.
- **Beyond rates.** Heartbeat intervals (heart-rate variability) and breathing patterns (apnoea) need cleaner signals and longer, tracked estimates.

??? note "The maths: the IQ arc and the heartbeat's phase swing"
    With chest displacement $x(t) = x_r(t) + x_h(t)$ and static clutter $c$ in the same bin,

    $$
    y(t) = c + A\,e^{j\left(\phi_0 + \frac{4\pi}{\lambda}x(t)\right)} + n(t),
    $$

    an arc of radius $A$ centred on $c$. Removing $c$ (circle fit or mean) and unwrapping the angle gives
    $\frac{4\pi}{\lambda}x(t)$. A heartbeat of $0.25$ mm at 60 GHz is a phase swing of $\pm 0.63$ rad, which is easy to measure
    when the body is otherwise still.

## Further reading

- C. Li, V. M. Lubecke, O. Boric-Lubecke and J. Lin, "A review on recent advances in Doppler radar sensors for noncontact healthcare monitoring," *IEEE Trans. Microw. Theory Techn.*, vol. 61, no. 5, 2013.
- A. D. Droitcour et al., "Range correlation and I/Q performance benefits in single-chip silicon Doppler radars for noncontact cardiopulmonary monitoring," *IEEE Trans. Microw. Theory Techn.*, vol. 52, no. 3, 2004.

---

:octicons-arrow-left-24: [Drone Detection and Parameter Estimation](drone-sensing.md) &nbsp;·&nbsp; [In-Cabin Sensing](in-cabin-sensing.md) :octicons-arrow-right-24:
