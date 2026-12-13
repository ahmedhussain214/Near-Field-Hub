---
title: "Synthetic Aperture Radar (SAR)"
description: "How a moving radar synthesises a large aperture, why point targets trace hyperbolas, and how back-projection focuses them. Interactive spotlight-SAR demo."
---

# Synthetic Aperture Radar (SAR)

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - How motion turns one small antenna into a **synthetic aperture** hundreds of metres long
    - **Range migration**: why every point target traces a hyperbola in the raw data
    - Image formation by **back-projection**, pulse by pulse

    **Assumes:** [Radar Imaging Basics](radar-imaging-basics.md).

---

## 1. An aperture built over time

Cross-range resolution needs a large aperture: $\delta_x \approx \lambda R/(2L)$. An X-band radar imaging the ground from
10 km would need an antenna hundreds of metres long to resolve a car. SAR avoids building it: a small antenna on an aircraft
or satellite records echoes **at many positions along its flight path**, stores them, and combines them coherently later. The
flight path becomes the aperture.

Two things make this work:

- The radar keeps a **stable phase reference** from pulse to pulse, so echoes recorded at different times can be added as if
  they had been received by one long array.
- The processor knows the **platform position** for every pulse (to a fraction of a wavelength), so it can predict the path
  length to every point in the scene.

## 2. Hyperbolas in the raw data

As the platform flies past, its distance to a point target first shrinks and then grows: $R(u) = \sqrt{R_0^2 + (u - x)^2}$. In
the range-compressed data (one row per pulse), each target traces a **hyperbola**. When the synthetic aperture is long, the
hyperbola spans many range cells (**range migration**), and a simple FFT along the rows no longer focuses the target.

<div class="nf-demo" data-demo="sar"></div>

Things to try:

- **Watch the image sharpen.** At the start the image is smeared in cross-range, just as a single antenna would see it. As the
  aperture grows, each smear narrows into a point. The pair of targets 30 cm apart separates only once enough aperture has been flown.
- **Short aperture.** Set 10 m: the hyperbolas are nearly flat and the image stays blurred in cross-range (about 75 cm).
- **Long aperture.** Set 150 m: the hyperbolas bend over many range cells, and back-projection still focuses every point,
  because it follows the exact range history.

??? note "The maths: resolution and back-projection"
    With $L$ the synthetic aperture length, the angle subtended at the scene is $\Delta\theta \approx L/R_0$, and

    $$
    \delta_x = \frac{\lambda}{2\Delta\theta} = \frac{\lambda R_0}{2L}.
    $$

    The 2 (rather than 1 for a real array) comes from the two-way path: the phase changes twice as fast with position as for a
    one-way link. Back-projection forms each pixel $\mathbf p$ by summing the range-compressed pulses $s_u(R)$ at that pixel's
    exact range, with the carrier phase removed:

    $$
    I(\mathbf p) = \sum_u s_u\big(R_u(\mathbf p)\big)\, e^{+j2k_cR_u(\mathbf p)} .
    $$

    It handles any flight path and any amount of range migration, at a cost proportional to (pixels × pulses). Faster methods
    (range-Doppler, chirp scaling, ω-k) use FFTs and are compared in [Image Formation Methods](image-formation.md).

## 3. SAR modes, and SAR in the near field

- **Stripmap**: the beam points to the side at a fixed angle; resolution is limited to about half the antenna length.
- **Spotlight** (the demo): the beam is steered to stay on one scene; longer aperture, finer resolution, smaller area.
- **Circular / 3D SAR**: the platform circles the scene, giving views from all sides.

Spaceborne SAR operates deep in the far field of its *real* antenna but in the near field of its *synthetic* one, which is why
SAR processing has always had to handle curved wavefronts. Short-range SAR (drones, rail-mounted scanners, vehicles) pushes
this further: the scene is then in the near field even across the whole synthetic aperture. That is the setting of
[near-field imaging](near-field-imaging.md).

## Further reading

- M. Soumekh, *Synthetic Aperture Radar Signal Processing*, Wiley, 1999.
- I. G. Cumming and F. H. Wong, *Digital Processing of Synthetic Aperture Radar Data*, Artech House, 2005.
