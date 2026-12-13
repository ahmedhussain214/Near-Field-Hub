---
title: "Near-Field Measurements in Anechoic Chambers"
description: "Why large antennas are measured in their near field, how a scanning probe and a near-field to far-field transformation recover the far-field pattern, and the main scanner types."
---

# Near-Field Measurements in Anechoic Chambers

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - Why measuring a large antenna directly in its far field is impractical
    - How a **near-field scanner** measures the field close to the antenna and **transforms** it to the far field
    - Planar, cylindrical and spherical scanners, and what they need to work

    **Assumes:** [Near and Far Field from Maxwell's Equations](near-and-far-field.md).

---

## 1. The problem: the far field is far away

An antenna's radiation pattern is defined in its **far field**, beyond $2D^2/\lambda$. For large or high-frequency antennas
that distance is huge:

| Antenna | Frequency | $2D^2/\lambda$ |
|---|---|---|
| 0.3 m array | 28 GHz | 17 m |
| 1 m reflector | 30 GHz | 200 m |
| 0.5 m array | 140 GHz | 233 m |

An outdoor range that long suffers from weather, reflections from the ground and interference. Indoors, it does not fit.

## 2. The idea: measure close, compute far

The field near an antenna contains **all** the information about its far field: the far field is just the near field propagated
further, which Maxwell's equations do exactly. So instead of moving far away:

1. Place the antenna under test (AUT) in an **anechoic chamber**, a room lined with absorbers (pyramids of carbon-loaded foam)
   that suppress reflections, so the antenna "sees" free space.
2. Move a small **probe** antenna over a surface close to the AUT, typically 3 to 5 wavelengths away, outside the reactive
   near field. Record **amplitude and phase** at points spaced at most $\lambda/2$ apart.
3. Decompose the measured field into the plane waves (or spherical waves) that make it up, and propagate them to infinity.
   This **near-field to far-field transformation** gives the far-field pattern.

## 3. Try it

The demo uses a planar scan (in 2D). The probe moves along a line in front of a 10-wavelength antenna, records the field,
and the transformation turns the scan into a far-field pattern.

<div class="nf-demo" data-demo="nf-scan"></div>

Things to notice:

1. The measured amplitude along the scan line (bottom left) looks nothing like the far-field pattern, yet after the
   transformation the two patterns on the right agree.
2. The agreement holds inside the **valid angle** (shaded). It is limited because the scan line has a finite length: rays
   leaving the antenna at steep angles miss it. A longer scan, or a closer one, widens the valid angle.
3. Choose *Aperture with a phase error*. The far-field pattern fills in its nulls and raises its side lobes, and the scan
   still reproduces it. The same data can be propagated **back** to the aperture to locate the defect, a technique called
   **antenna diagnostics**.

??? note "The transformation for a planar scan"
    For a scan on the plane $z = z_0$, the plane-wave spectrum is the Fourier transform of the measured field,
    $A(k_x, k_y) = \iint E(x, y, z_0)\, e^{\,j(k_x x + k_y y)}\,dx\,dy$. Each plane wave travels in the direction
    $(k_x, k_y, k_z)$ with $k_x = k\sin\theta\cos\phi$, $k_y = k\sin\theta\sin\phi$, so the far-field pattern is
    $F(\theta, \phi) \propto \cos\theta\; A(k\sin\theta\cos\phi,\, k\sin\theta\sin\phi)$. With samples spaced $\le\lambda/2$, this
    is computed with an FFT. A **probe correction** removes the effect of the probe's own pattern.

## 4. Three scanner geometries

| Scanner | Probe moves over | Best for | Valid angle |
|---|---|---|---|
| **Planar** | a flat plane in front of the AUT | high-gain antennas that radiate forward (reflectors, arrays) | limited, like the demo |
| **Cylindrical** | a cylinder around the AUT | fan beams, base-station antennas | full in azimuth, limited in elevation |
| **Spherical** | a sphere around the AUT | any antenna, including low-gain and omnidirectional ones | the full sphere |

A related alternative is the **compact antenna test range (CATR)**: a large, precisely shaped reflector turns the spherical
wave from a feed into a plane wave over a "quiet zone", so the far field can be measured directly in a small room.

## 5. Practical requirements

- **Distance:** a few wavelengths from the AUT, so that the probe does not disturb the antenna through reactive coupling.
- **Sampling:** at most $\lambda/2$ between points (Nyquist), or more densely when the probe is very close.
- **Phase:** both amplitude and phase must be measured, which needs a vector network analyser and stable cables.
- **Positioning accuracy:** errors of a small fraction of a wavelength matter, which is demanding at mmWave and THz frequencies.

## 6. Key takeaways

- The near field contains all the information about the far field.
- A probe scanned close to the antenna, plus a near-field to far-field transformation, replaces a range hundreds of metres long.
- Planar, cylindrical and spherical scanners trade complexity for angular coverage.
- The same data can be propagated back to the aperture to diagnose faulty elements.

**Next:** [E and H in Each Field Region](field-regions-e-h.md).
