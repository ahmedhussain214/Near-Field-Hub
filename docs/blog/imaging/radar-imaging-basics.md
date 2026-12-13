---
title: "Radar Imaging Basics: Resolution and the Point-Spread Function"
description: "How a radar forms an image, what sets range and cross-range resolution, and the point-spread function. Interactive back-projection demo."
---

# Radar Imaging Basics

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - What a radar image is: a map of **reflectivity** in range and cross-range
    - **Range resolution** comes from bandwidth, **cross-range resolution** from aperture
    - The **point-spread function**, the image of a single point, as the way to judge any imaging system

---

## 1. Two questions: how far, and which direction

A radar image answers two questions for every reflector in a scene: **how far away** is it (range) and **where across the
beam** is it (cross-range). Each question is answered by a different resource.

- **Range** comes from **time delay**. A short pulse, or equivalently a wide **bandwidth** $B$, lets the radar tell apart two
  echoes that arrive close together. Two reflectors are resolved in range if they are at least

    $$
    \delta_r = \frac{c}{2B}
    $$

    apart (the 2 is for the round trip). 1 GHz of bandwidth gives 15 cm.

- **Cross-range** comes from **angle**, which needs an **aperture**: a large antenna, an array, or a moving antenna that sweeps
  out a large aperture over time. An aperture of length $L$ at distance $R$ resolves

    $$
    \delta_x \approx \frac{\lambda R}{2L} .
    $$

    Cross-range resolution **degrades with distance**, while range resolution does not. That asymmetry drives most of radar
    imaging, and, as we will see, it is exactly what the near field changes.

## 2. The point-spread function

The cleanest way to judge an imaging system is to image a single point and look at the result: the **point-spread function
(PSF)**. Its −3 dB width in each direction is the resolution, and its side lobes set how much a strong target can hide a weak
one nearby. A real image is the scene's reflectivity convolved with the PSF, at least where the PSF does not change with position.

<div class="nf-demo" data-demo="img-psf"></div>

Things to try:

- **Bandwidth.** Shrink it to 0.1 GHz: the targets stretch into long streaks along range. Raise it to 4 GHz: they become sharp.
- **Aperture.** Shrink it to 10 cm: the two targets on the right (25 cm apart) merge in cross-range. Lengthen it to 1.5 m: they separate.
- **Distance.** Drag a target to the top of the scene. Its cross-range blur grows; its range blur does not.

??? note "The maths: back-projection of a point target"
    A monostatic aperture position $\mathbf a_n$ illuminates the scene with frequencies $f \in [f_c - B/2,\, f_c + B/2]$ and
    records $s_n(f) = \sum_t \sigma_t\, e^{-j2kR_{n,t}}$, with $R_{n,t} = \lVert\mathbf p_t - \mathbf a_n\rVert$ and $k = 2\pi f/c$.
    The **back-projection** image undoes each path's phase for every pixel $\mathbf p$:

    $$
    I(\mathbf p) = \sum_n \int s_n(f)\, e^{+j2kR_n(\mathbf p)}\,df
    = B\sum_n\sum_t \sigma_t\,\operatorname{sinc}\!\Big(\frac{2B\,\Delta R}{c}\Big)\,e^{\,j2k_c\Delta R},
    \qquad \Delta R = R_n(\mathbf p) - R_{n,t}.
    $$

    The sinc gives the range resolution $c/2B$; the phase term $e^{j2k_c\Delta R}$ adds coherently across the aperture only near
    the true position, which gives the cross-range resolution. The demo evaluates exactly this sum.

## 3. Where we go from here

Every imaging system in this category is a way of getting **bandwidth** and **aperture**:

| System | Bandwidth from | Aperture from |
|---|---|---|
| Real-aperture array radar | wideband waveform | many antennas ([data cube](radar-data-cube.md), [MIMO](mimo-virtual-arrays.md)) |
| [SAR](sar.md) | wideband waveform | radar moving past the scene |
| [ISAR](isar.md) | wideband waveform | target rotating in front of the radar |
| [Near-field imaging](near-field-imaging.md) | optional | a large aperture close to the scene |
| [Angle–Doppler imaging](angle-doppler-imaging.md) | optional | motion seen from many angles across a large aperture |

## Further reading

- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014.
- M. Soumekh, *Synthetic Aperture Radar Signal Processing*, Wiley, 1999.
