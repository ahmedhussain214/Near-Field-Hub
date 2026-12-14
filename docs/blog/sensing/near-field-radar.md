---
title: "Near-Field Radar: Range from Wavefront Curvature"
description: "When a radar's aperture is large or the target close, echoes arrive with curved wavefronts and a single array measures range as well as direction, even without bandwidth. Interactive far-field versus near-field imaging demo."
---

# Near-Field Radar: Range from Wavefront Curvature

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Why a large aperture sees **curved wavefronts**
    - **Range from curvature**: joint range–angle estimation with one narrowband array
    - How this changes resolution, processing and the radar's design

    **Assumes:** [Space–Time Adaptive Processing (STAP)](stap.md).

---

## 1. When plane waves stop being a good model

Everything so far assumed that the echo reaches the array as a **plane wave**: the phase across the array is a straight
ramp whose slope gives the direction. That is true when the target is far beyond the Fraunhofer distance
$2D^2/\lambda$. A 1 m array at 28 GHz has a Fraunhofer distance of 187 m; at 77 GHz, 513 m. Indoor, automotive and
short-range radars with large apertures work well **inside** it, where the wavefront is curved
([wavefront curvature](../introduction/wavefront-propagation.md)).

The curvature is information. The phase across the array is no longer a straight ramp but a slightly bent curve whose
bend depends on the **distance**. Matching the received phases with **spherical** wavefronts (focusing) estimates range and
direction together, from a single frequency.

<div class="nf-demo" data-demo="nf-radar"></div>

Things to try:

- **Two targets 1.5 m apart in range, same direction.** The far-field image shows one vertical stripe: it knows the direction only. The near-field image separates them.
- **Shrink the aperture to 0.2 m.** The near-field spot stretches out in range and the targets merge: range resolution from curvature grows as $\lambda (r/D)^2$.
- **Move the targets out.** The same happens with distance, quadratically.
- **77 GHz.** A shorter wavelength sharpens both angle and range.

## 2. What changes in practice

- **Processing.** Steering vectors depend on $(r, \theta)$, not on $\theta$ alone, so the search is two-dimensional. Back-projection or polar-grid codebooks replace the FFT ([image formation](../imaging/image-formation.md)).
- **Monostatic arrays.** When every element transmits and receives (or a MIMO virtual array is used), the phase is $2k|\mathbf p - \mathbf e_n|$: twice as sensitive to geometry, which also halves the element spacing needed to avoid grating lobes ($\lambda/4$ physical, or a $\lambda/2$ virtual array).
- **Bandwidth is still useful.** Range from curvature is fine only close to the array; bandwidth gives range resolution at any distance. Near-field radars combine both.
- **Velocity.** A moving target also has a different Doppler shift at every element: the next post.

??? note "The maths: the near-field steering vector"
    For a monostatic array with elements at $\mathbf e_n$ and a point target at $\mathbf p = (r\sin\theta, r\cos\theta)$:

    $$
    a_n(r, \theta) = e^{-j\frac{4\pi}{\lambda}\lVert\mathbf p - \mathbf e_n\rVert}
    \approx e^{-j\frac{4\pi}{\lambda}\left(r - x_n\sin\theta + \frac{x_n^2\cos^2\theta}{2r}\right)}.
    $$

    The linear term gives direction; the quadratic (Fresnel) term $x_n^2\cos^2\theta/2r$ gives range. When it is much
    smaller than a radian over the aperture, i.e. beyond about $2D^2/\lambda$, range information disappears.

## Further reading

- D. M. Sheen, D. L. McMakin and T. E. Hall, "Three-dimensional millimeter-wave imaging for concealed weapon detection," *IEEE Trans. Microw. Theory Techn.*, vol. 49, no. 9, 2001.
- A. Guerra, F. Guidi and D. Dardari, "Single-anchor localization and orientation performance limits using massive arrays: MIMO vs. beamforming," *IEEE Trans. Wireless Commun.*, vol. 17, no. 8, 2018.

---

:octicons-arrow-left-24: [Separating the Transmitters: TDM, DDM and CDM](mimo-waveform-separation.md) &nbsp;·&nbsp; [Near-Field MIMO Radar](near-field-mimo-radar.md) :octicons-arrow-right-24:
