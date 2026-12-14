---
title: "Single-Anchor Localization in the Near Field"
description: "How one large array locates a user in angle and range from a single narrowband pilot, using wavefront curvature. Interactive likelihood map with the Cramér–Rao bound."
---

# Single-Anchor Localization in the Near Field

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 6 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - Why a **single** large array can measure **range** as well as angle
    - The **likelihood map** of a near-field array, and why the far-field model loses range
    - What the measurement needs: aperture, frequency, calibration, SNR

    **Assumes:** [AoA](aoa-triangulation.md), [Array Response Vectors](../introduction/array-response-vectors.md).

---

## 1. One anchor, full position

Every classical method needs **several anchors**: one range is a circle, one bearing is a line. A large array in the near field
breaks this rule. When the user is closer than the far-field distance $2D^2/\lambda$, the wavefront arriving across the array is
visibly **curved**, and its curvature depends on distance. The phases across the array therefore encode **both** the direction
and the range of the user, from **one** anchor and **one** frequency, without any bandwidth.

The receiver compares the received phases with the phases predicted for every candidate position (the near-field array
response vector) and picks the best match. The result is a likelihood map with a peak at the user.

<div class="nf-demo" data-demo="nf-single"></div>

Things to try:

- **Far-field model.** Switch the receiver to the plane-wave model: the map becomes rays from the array, and range is lost. That is
  what a conventional AoA receiver sees, even if the user is physically close.
- **Move the user away.** The bright spot stretches along the ray; beyond about a tenth of 2D²/λ the range information fades. The CRB ellipse shows it.
- **Bigger array or higher frequency.** Both push 2D²/λ out and shrink the ellipse; at 7 GHz the same array loses range much closer in. (The [accuracy post](near-field-accuracy.md) also covers 100 GHz.)
- **SNR.** Even at 0 dB per antenna, the coherent gain of hundreds of antennas gives centimetre-level bounds close to the array.

??? note "The maths: the near-field signal model and its estimator"
    With antennas at $x_n$ on a line and a user at $\mathbf p = (x, y)$, the received pilot is

    $$
    y_n = g\, e^{-jk\lVert\mathbf p - \mathbf e_n\rVert} + w_n,\qquad n = 1, \dots, N,
    $$

    with unknown complex gain $g$. Maximum likelihood estimation then reduces to

    $$
    \hat{\mathbf p} = \arg\max_{\mathbf p}\ \frac{|\mathbf a(\mathbf p)^\mathsf H\mathbf y|^2}{\lVert\mathbf a(\mathbf p)\rVert^2},
    $$

    which is the map in the demo (a 2D search, refined locally). Expanding $\lVert\mathbf p - \mathbf e_n\rVert \approx r - x_n\sin\theta + \tfrac{x_n^2\cos^2\theta}{2r}$
    shows the linear term (angle) and the quadratic term (range). In the far-field model, the quadratic term is dropped, and so is the range.

## 2. What it takes

- **Aperture and frequency.** Range information scales with $(D/r)^2/\lambda$: metre-scale arrays at mmWave/sub-THz, or very large arrays at FR3.
- **Calibration.** Element positions and phases must be known to a fraction of a wavelength; uncalibrated phase errors look like curvature.
- **Visibility.** Very large arrays may not see the user from every element (blockage, element patterns); models must allow for it.
- **Multipath.** Reflections appear as extra peaks (virtual sources), which can themselves be used for mapping.

## Further reading

- Y.-D. Huang and M. Barkat, "Near-field multiple source localization by passive sensor array,"
  *IEEE Trans. Antennas and Propagation*, vol. 39, no. 7, 1991.
- A. Guerra, F. Guidi and D. Dardari, "Single-anchor localization and orientation performance limits using massive arrays: MIMO vs. beamforming,"
  *IEEE Trans. Wireless Communications*, vol. 17, no. 8, 2018.
