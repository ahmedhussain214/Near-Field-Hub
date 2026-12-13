---
title: "Near-Field Imaging: Resolution Beyond the Far Field"
description: "Why a large aperture close to the scene resolves finer cross-range detail and can resolve range without bandwidth. Interactive point-spread function versus distance."
---

# Near-Field Imaging: Resolution Beyond the Far Field

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - Why imaging **close to a large aperture** gives very fine **cross-range** resolution
    - How the **curvature of the wavefront** gives **range** resolution, even with a single frequency
    - Where these gains end, and what they mean for 6G arrays and short-range scanners

    **Assumes:** [Radar Imaging Basics](radar-imaging-basics.md), [Beam Depth](../introduction/beam-depth.md).

---

## 1. The far-field picture, and what changes

In the far field, an aperture resolves only **angle**. Cross-range resolution is then (angle × distance), which gets worse as
the scene moves away, and **range** must come entirely from bandwidth: $\delta_r = c/2B$. A narrowband radar in the far
field cannot tell how far away a target is.

Bring the scene inside the near field of the aperture and both statements change:

- **Cross-range.** The resolution $\approx 0.44\,\lambda r/D$ keeps improving as $r$ shrinks, down to a few wavelengths when the
  scene is as close as the aperture is large. A 1 m array at 28 GHz, 2 m away, resolves about 1 cm.
- **Range without bandwidth.** The wavefront from a nearby point is curved, and its curvature depends on distance. Focusing on
  a point therefore picks out its **distance** as well as its direction. The image has a finite **depth of focus**: the same
  [beam depth](../introduction/beam-depth.md) as near-field beamforming, but for a round trip.

<div class="nf-demo" data-demo="nf-res"></div>

Things to try:

- **Narrowband, close.** Bandwidth 0 and distance about 2 m with D = 0.5 m: the point-spread function is a compact spot. The
  aperture alone resolves both directions, so a single-frequency system can form a **3D image**.
- **Move away.** Past about 0.09·2D²/λ, the range focus stretches out and disappears; only cross-range is left, as in the far field.
- **Add bandwidth.** With 1–3 GHz, range resolution is held at c/2B everywhere. In the near field the aperture beats that floor.
- **Angle.** At 60° the effective aperture shrinks by cos θ and both resolutions degrade.

??? note "The maths: depth of focus of a monostatic aperture"
    For a target on boresight at distance $r$, the round-trip phase error across the aperture when focusing at $r + \Delta$ is
    approximately

    $$
    \Delta\phi(x) \approx 2k\,\frac{x^2}{2}\Big(\frac{1}{r} - \frac{1}{r + \Delta}\Big) \approx \frac{k x^2 \Delta}{r^2}.
    $$

    Requiring the focus to drop by 3 dB gives a depth (full width) of

    $$
    \delta_r^{\text{NF}} \approx 3.5\,\lambda\Big(\frac{r}{D}\Big)^2 \qquad (r \lesssim 0.09\cdot 2D^2/\lambda),
    $$

    a value checked numerically against the exact back-projected PSF (the constant varies from 3.5 to 3.8 over that range). It
    grows as $r^2$, so it is useful only close to the aperture, and beyond about $0.09\cdot 2D^2/\lambda$ the main lobe no longer
    closes. The cross-range width is $\approx 0.44\,\lambda r/D$ (−3 dB, uniform weighting), about half the one-way value because
    of the round trip.

## 2. Why this matters

**Short-range scanners** already rely on it: a millimetre-wave body scanner uses a 1–2 m aperture at a distance of about 1 m.
Its images resolve a few millimetres across, and range comes from wavefront curvature as much as from bandwidth.

**Large communication arrays** are the new case. An extremely large array (XL-MIMO) or a reconfigurable intelligent surface at
mmWave or sub-THz is metres across, so everything within tens of metres is in its near field. The same hardware that serves
users could **image the room** with fine resolution, and, with narrowband pilots alone, could still locate objects in
3D. This is the imaging side of near-field integrated sensing and communication.

There are costs:

- **No FFT shortcut.** The far-field FFT is no longer valid, so image formation needs back-projection, ω-k or a model-based method
  (see [Image Formation Methods](image-formation.md)).
- **Position-dependent PSF.** The resolution varies strongly with position, so the image is sharp near the aperture and blurred far away.
- **Element patterns and visibility.** For very large arrays, edge elements see a close target at steep angles and contribute
  less, which reduces the effective aperture.
- **Calibration.** Coherent imaging over a metre-scale aperture needs phase calibration to a small fraction of a wavelength.

## Further reading

- D. M. Sheen, D. L. McMakin and T. E. Hall, "Three-dimensional millimeter-wave imaging for concealed weapon detection,"
  *IEEE Trans. Microwave Theory and Techniques*, vol. 49, no. 9, 2001.
- See the relevant section of the [reading list](../../papers.md).
