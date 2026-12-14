---
title: "Near-Field MIMO Radar"
description: "Why the virtual array of a MIMO radar is a far-field idea, how large its errors become at short range, and why near-field MIMO images must use the true transmitter and receiver positions. Interactive three-model imaging demo."
---

# Near-Field MIMO Radar

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Two approximations: **plane waves** and the **virtual array** (midpoint) model
    - Why the midpoint error grows with the **transmitter–receiver distance**, not the virtual aperture
    - When each approximation fails, and what to use instead

    **Assumes:** [Near-Field Radar: Range from Wavefront Curvature](near-field-radar.md), [MIMO Radar and the Virtual Array](mimo-radar.md).

---

## 1. Midpoints are a far-field idea

The [virtual array](mimo-radar.md) replaces each transmitter–receiver pair by one element. Behind it are two approximations:

- **Plane waves** (far field): the path is $2R - (x_t + x_r)\sin\theta$, linear in the element positions.
- **Midpoints** (the monostatic equivalent): the pair is replaced by one transmit-and-receive element halfway between them,
  with path $2|\mathbf p - \mathbf m|$. This keeps the wavefront curvature, so it looks like a near-field model, but it
  is still an approximation.

The exact path is $|\mathbf p - \mathbf x_t| + |\mathbf p - \mathbf x_r|$. The midpoint model misses it by about
$(x_t - x_r)^2\cos^2\theta/4R$. The error grows with the **distance between the transmitter and the receiver**, and MIMO arrays
place them far apart on purpose. Close to the radar, both approximations defocus the image.

<div class="nf-demo" data-demo="nf-mimo"></div>

Things to try:

- **0.6 m, 12 cm array** (Fraunhofer distance 7.7 m). Far-field focusing loses up to 6 dB and the midpoint model up to 3 dB; only the exact paths give sharp points.
- **0.3 m.** The midpoint model is now worse still, losing up to 8.5 dB.
- **2 m.** The midpoint model loses only 0.2 dB: its error has fallen below λ/8. The far-field model is still slightly off.
- **25 cm array at 2 m.** The midpoint model loses 4 dB again: doubling the aperture moves the limit four times further away.

## 2. In practice

| Model | Valid beyond | Used for |
|---|---|---|
| Plane waves | $\approx 2D^2/\lambda$ (Fraunhofer) | FFT beamforming, most automotive radar |
| Midpoint (virtual array) | $\approx 2 d_{tr}^2/\lambda$, $d_{tr}$ the largest transmitter–receiver distance | monostatic imaging algorithms on MIMO data |
| Exact paths | everywhere | back-projection |

Back-projection with the exact path costs the same as with the midpoint path, so short-range MIMO imagers (body scanners,
[in-cabin sensors](in-cabin-sensing.md), gesture radars) usually use it. Fast FFT-based imaging needs monostatic data; it can be
used after a **multistatic-to-monostatic correction** that removes the midpoint error for each pair before processing.

The [Imaging](../imaging/mimo-virtual-arrays.md) category derives the same error from the imaging side.

??? note "The maths: expanding the two paths"
    For a target at distance $R$ and angle $\theta$ from the array centre, a second-order expansion gives

    $$
    |\mathbf p - \mathbf x| \approx R - x\sin\theta + \frac{x^2\cos^2\theta}{2R}.
    $$

    Exact path: $2R - (x_t + x_r)\sin\theta + \dfrac{(x_t^2 + x_r^2)\cos^2\theta}{2R}$.
    Midpoint path with $m = (x_t + x_r)/2$: $2R - (x_t + x_r)\sin\theta + \dfrac{(x_t + x_r)^2\cos^2\theta}{4R}$.
    Their difference is

    $$
    \Delta = \frac{(x_t - x_r)^2\cos^2\theta}{4R},
    $$

    and keeping $\Delta < \lambda/8$ needs $R > 2\,d_{tr}^2/\lambda$. For the 12 cm array of the demo, $d_{tr} = 6.1$ cm and the
    limit is about 1.9 m.

## Further reading

- X. Zhuge and A. G. Yarovoy, "A sparse aperture MIMO-SAR-based UWB imaging system for concealed weapon detection," *IEEE Trans. Geosci. Remote Sens.*, vol. 49, no. 1, 2011.
- M. E. Yanik and M. Torlak, "Near-field MIMO-SAR millimeter-wave imaging with sparsely sampled aperture data," *IEEE Access*, vol. 7, 2019.
- D. M. Sheen, D. L. McMakin and T. E. Hall, "Three-dimensional millimeter-wave imaging for concealed weapon detection," *IEEE Trans. Microw. Theory Techn.*, vol. 49, no. 9, 2001.

---

:octicons-arrow-left-24: [Near-Field Radar: Range from Wavefront Curvature](near-field-radar.md) &nbsp;·&nbsp; [Doppler Across the Aperture](doppler-across-aperture.md) :octicons-arrow-right-24:
