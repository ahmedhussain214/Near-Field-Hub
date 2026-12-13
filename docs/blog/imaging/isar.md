---
title: "Inverse SAR (ISAR)"
description: "Imaging a rotating target from a fixed radar: Doppler as cross-range, resolution from the rotation angle, and migration through resolution cells. Interactive demo."
---

# Inverse SAR (ISAR)

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - ISAR: the radar is still, the **target rotates**
    - Why **Doppler measures cross-range**, and the range–Doppler image
    - Resolution from the **rotation angle**, and what goes wrong when it is large

    **Assumes:** [SAR](sar.md).

---

## 1. SAR turned inside out

In SAR the radar moves past a still scene. In **inverse SAR** the radar is still and the **target moves**: a ship rolling and
pitching, an aircraft turning, a satellite tumbling, a car on a turntable. What matters is the change in **aspect angle**: if
the target rotates by $\Delta\theta$ while the radar watches, it is as if the radar had flown an arc of the same angle around it.

Rotation gives every point on the target a velocity proportional to its distance from the rotation centre. The radial part
of that velocity, and so its **Doppler shift**, is proportional to the point's **cross-range** position:

$$
f_D = \frac{2\,\omega\,x}{\lambda} .
$$

So a Fourier transform over the pulses (slow time) sorts scatterers by cross-range, and a Fourier transform over frequency sorts
them by range: a **range–Doppler image** from a 2D FFT.

<div class="nf-demo" data-demo="isar"></div>

Things to try:

- **Rotation angle.** At 0.5° the aircraft is a blur in cross-range; at 3° its wings and tail are clear. Cross-range resolution
  depends only on the rotation angle and wavelength, $\lambda/(2\Delta\theta)$, not on distance. This is why ISAR can image a
  ship 50 km away.
- **Too much rotation.** Go past about 5° (at 0.3 GHz), or raise the bandwidth to 1 GHz at 3°: the wing tips start to smear. They move
  through more than a range cell during the observation, which the simple FFT does not model (**migration through resolution cells**).
- **Bandwidth.** Below 0.2 GHz the range axis collapses to a few cells.

??? note "The maths: ISAR signal model"
    A scatterer at $(x, y)$ in target coordinates, after rotation by $\theta$, is at range $r = y\cos\theta - x\sin\theta$ from
    the rotation centre. The echo at frequency $f$ and aspect $\theta$ is

    $$
    s(f,\theta) = \sum_i \sigma_i\, \exp\!\Big(-j\frac{4\pi f}{c}\,(y_i\cos\theta - x_i\sin\theta)\Big)
    \approx \sum_i \sigma_i\, \exp\!\Big(-j\frac{4\pi f}{c}y_i\Big)\exp\!\Big(+j\frac{4\pi f_c}{c}x_i\,\theta\Big)
    $$

    for small $\theta$. It is a 2D complex exponential in $(f, \theta)$, so a 2D FFT focuses it, with resolutions
    $c/2B$ in range and $\lambda/(2\Delta\theta)$ in cross-range. The approximation fails when $x_i\Delta\theta$ approaches a range cell
    ($c/2B$), or when $f$ varies too much across the band. **Polar-format** processing (resampling $(f,\theta)$ onto a Cartesian
    grid) or back-projection then restores focus.

## 2. In practice

The hard part of real ISAR is that the motion is **not controlled**: the target also translates, and its rotation rate is unknown
and not constant. Processing therefore starts with **motion compensation** (range alignment and phase autofocus) and often uses
time–frequency methods when the rotation is irregular. The rotation rate also has to be estimated to put the Doppler axis in metres.

A useful link to the near field: ISAR gets cross-range from **angular diversity created by motion**. A large near-field aperture
gets angular diversity **across its elements** instead. Combining the two, motion and a large aperture, leads to
[angle–Doppler imaging](angle-doppler-imaging.md).

## Further reading

- V. C. Chen and M. Martorella, *Inverse Synthetic Aperture Radar Imaging: Principles, Algorithms and Applications*, SciTech, 2014.
