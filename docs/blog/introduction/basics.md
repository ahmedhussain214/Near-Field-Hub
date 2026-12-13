---
title: Basics of the Radiative Near Field
description: What the radiative near field is, where it begins and ends, and why it matters for 6G.
---

# Basics of the Radiative Near Field

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 10 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - The three regions around any radiating aperture: reactive near field, radiative near field, far field
    - The boundary distances $0.62\sqrt{D^3/\lambda}$ and $2D^2/\lambda$, with numbers for real systems
    - Why extremely large arrays and higher frequencies put everyday users in the near field
    - What changes physically and what it lets us do

---

## 1. Why talk about the near field now?

For decades, wireless system design relied on a convenient assumption: the transmitter and receiver
are far enough apart that a wave arriving at an antenna array is **planar**. Under that assumption
every array element sees the same wave, shifted only by a direction-dependent delay. The channel
then depends on the **angle** of arrival or departure, but not on the **distance**.

Two trends in 5G-Advanced and 6G break this assumption:

1. **Larger apertures.** Extremely large-scale MIMO (XL-MIMO) arrays, reconfigurable intelligent
   surfaces (RIS), and distributed or building-integrated antennas reach physical sizes $D$ of
   tens of centimetres to several metres.
2. **Higher frequencies.** Moving to mmWave (24–100 GHz) and sub-THz (100–300 GHz) shrinks the
   wavelength $\lambda$.

The distance beyond which the planar model is accurate, the **Rayleigh (Fraunhofer) distance**
$2D^2/\lambda$, grows with the *square* of the aperture and *linearly* with frequency.
Together, the two trends move this boundary from a few metres to tens or hundreds of metres, so
users, targets and scatterers increasingly sit inside it.

## 2. The three field regions

Around any radiating aperture of largest dimension $D$, the space is conventionally divided into three regions[^balanis]:

<figure markdown>
![Field regions](../../assets/figures/fig_regions.png){ width="720" }
<figcaption>Field regions around a radiating aperture. Wavefronts are curved (spherical) in the radiative near field and approximately flat (planar) in the far field.</figcaption>
</figure>

| Region | Distance $r$ from the aperture | What dominates |
|---|---|---|
| **Reactive near field** | $r < 0.62\sqrt{D^3/\lambda}$ | Stored (evanescent) energy. E and H are not in phase and do not fall off as $1/r$. |
| **Radiative near field** (Fresnel region) | $0.62\sqrt{D^3/\lambda} \le r < 2D^2/\lambda$ | Radiating fields with **spherical wavefronts**. The angular field distribution still depends on $r$. |
| **Far field** (Fraunhofer region) | $r \ge 2D^2/\lambda$ | Locally **planar wavefronts**. The radiation pattern no longer depends on $r$. |

!!! note "Fine print"
    The far-field boundary $2D^2/\lambda$ is defined by a *phase-error tolerance* ($\pi/8$, derived in
    the [next post](wavefront-propagation.md)). It also assumes $r \gg D$ and $r \gg \lambda$. For
    electrically small antennas ($D \lesssim \lambda$) the reactive boundary is usually quoted as
    $\lambda/2\pi$ instead. These boundaries are not sharp physical walls. They mark where a given
    approximation stops being accurate.

This site is about the **radiative near field**: the fields still propagate and carry energy away,
as in the far field, but the wavefront curvature across the aperture can no longer be ignored.

## 3. How far is "far"? Some numbers

The plot below shows the Rayleigh distance against aperture size for four carrier frequencies.
The grey band marks typical indoor and small-cell link distances (1–200 m).

<figure markdown>
![Rayleigh distance vs aperture](../../assets/figures/fig_rayleigh_vs_aperture.png){ width="620" }
<figcaption>Rayleigh distance $2D^2/\lambda$ against aperture $D$. Code: <a href="../../../code/regions_and_rayleigh.py">regions_and_rayleigh.py</a>.</figcaption>
</figure>

| Carrier | $\lambda$ | $D = 0.1$ m | $D = 0.5$ m | $D = 1$ m |
|---|---|---|---|---|
| 3.5 GHz | 85.7 mm | 0.2 m | 5.8 m | 23 m |
| 28 GHz | 10.7 mm | 1.9 m | 47 m | 187 m |
| 100 GHz | 3.0 mm | 6.7 m | 167 m | 667 m |
| 300 GHz | 1.0 mm | 20 m | 500 m | 2 km |

A half-metre array at 28 GHz has a Rayleigh distance of about **47 m**, larger than a typical
mmWave cell radius. Most users in that cell are in the **radiative near field**, while the reactive
region (about 2 m here) is usually irrelevant for communication.

## 4. What changes in the radiative near field?

| | Far field (planar wave) | Radiative near field (spherical wave) |
|---|---|---|
| Channel depends on | angle $\theta$ only | angle $\theta$ **and** distance $r$ |
| Phase across the array | linear in element index | linear **+ quadratic** (and higher) terms |
| Beamforming | **beam steering**: energy goes along a direction | **beam focusing**: energy concentrates at a point |
| Users at the same angle | cannot be separated spatially | can be separated by **distance** |
| Line-of-sight MIMO | rank ≈ 1 between two compact arrays | rank > 1: extra **spatial degrees of freedom** |
| Sensing / localization | angle from one array, range from bandwidth | angle **and** range from a single array, even narrowband |

These differences are why the rest of the tutorial exists:

- **Communication** benefits from distance-domain multiplexing and extra degrees of freedom, but
  far-field codebooks, channel estimators and beam-training methods need rethinking.
- **Sensing and localization** can get range from wavefront curvature alone.
- **Imaging** works directly in the near field of the aperture, as in holography.

!!! warning "Near field ≠ NFC"
    *Near-field communication* (NFC, 13.56 MHz contactless payments) relies on **reactive**, inductive
    coupling over a few centimetres. This site is about the **radiative** near field of large arrays,
    a different regime with different physics.

## 5. Key takeaways

- The radiative near field lies between $0.62\sqrt{D^3/\lambda}$ and $2D^2/\lambda$. There, waves
  propagate but wavefronts are visibly curved across the aperture.
- The Rayleigh distance scales as $D^2 f$, so XL-MIMO at mmWave/sub-THz puts typical users inside it.
- Spherical wavefronts make the channel depend on distance as well as angle. That brings beam
  focusing, distance-based multiplexing, extra degrees of freedom and single-array localization.

**Next:** [Wavefront Propagation](wavefront-propagation.md) derives where $2D^2/\lambda$ comes from
and compares the exact, Fresnel and planar wavefront models.

[^balanis]: C. A. Balanis, *Antenna Theory: Analysis and Design*, 4th ed., Wiley, 2016, Sec. 2.2 (field regions). See also the [reading list](../../papers.md).
