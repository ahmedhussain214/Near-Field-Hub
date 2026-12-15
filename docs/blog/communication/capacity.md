---
title: "Near-Field Line-of-Sight MIMO: Rank, Streams and Capacity"
description: "How two arrays in line of sight get more than one stream: the singular values of the near-field channel, the effective number of streams ≈ D_tD_r/(λr), and the distance where it peaks."
---

# Near-Field Line-of-Sight MIMO: Rank, Streams and Capacity

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why a far-field line-of-sight link has **rank one**
    - Near field: **≈ D_tD_r/(λr)** strong singular values
    - The **MIMO Rayleigh distance D_tD_r/λ** and the distance where streams peak
    - Capacity with water-filling against a single beam

    **Assumes:** [Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves](degrees-of-freedom.md), [MIMO: The SVD and Water-Filling](mimo-svd-waterfilling.md).

---

## 1. Rank one in the far field

In [MIMO Channel Models](mimo-channel-models.md), a pure line-of-sight channel between two arrays was $\mathbf H =
\mathbf a_r\mathbf a_t^{\mathsf H}$: one transmit and one receive steering vector, rank one, one stream, whatever the number of
antennas. Spatial multiplexing needed scattering.

In the near field, every pair of antennas has its own path length $d_{mn}$, and the plane-wave factorisation breaks. The
columns of $\mathbf H$ become distinct curved wavefronts, and several singular values become large. The rule from the
[previous post](degrees-of-freedom.md) carries over with both apertures:

$$
N_{\rm streams} \approx \frac{D_t D_r}{\lambda\, r}\cos\theta_t\cos\theta_r, \qquad
\text{one stream beyond } r \approx \frac{D_t D_r}{\lambda}.
$$

$D_tD_r/\lambda$ is the distance at which the effective number of streams falls to one, sometimes called the effective MIMO
Rayleigh distance. It is much shorter than the Rayleigh distance of the larger array when the other array is small.

<div class="nf-demo" data-demo="c-losmimo"></div>

Things to try (8 × 32 antennas, λ/2 spacing, 28 GHz: D_tD_r/λ = 68.5 cm):

- **r = 17 cm (0.25 D_tD_r/λ).** 4.1 effective streams (rule: 4.0) and 50.5 bit/s/Hz at 20 dB, against 12.8 bit/s/Hz for one
  beam. All from line of sight, with no scattering.
- **r = 2.2 m.** 1.05 streams: rank one again, even though this is well inside the 5.5 m Rayleigh distance of the 32-antenna
  array.
- **Very close (2 cm).** The count *drops* (3.5): the end elements see each other at grazing angles. The number of streams peaks
  at a finite distance; for a large receive array and a small transmit array it sits near half the receive aperture.
- **Spacing 4λ.** Wider apertures with the same antennas push $D_tD_r/\lambda$ out by 64: this is why widely spaced sub-panels
  are attractive for line-of-sight MIMO.

## 2. What it means

Near-field LoS MIMO gives multiple streams between two devices without a rich scattering environment: kiosks, short-range
backhaul, a phone held near a large panel, chip-to-chip links. For cellular users with one or two antennas, the extra degrees
of freedom are better spent on serving several users, which is the next post.

??? note "The maths: effective number of streams"
    With eigenvalues $\lambda_i$ of $\mathbf H^{\mathsf H}\mathbf H$, the demo uses the effective rank

    $$
    N_{\rm eff} = \frac{\left(\sum_i \lambda_i\right)^2}{\sum_i \lambda_i^2},
    $$

    which equals the number of equal eigenvalues when the spectrum is flat and one when a single eigenvalue dominates. Capacity
    with channel knowledge at the transmitter is $\sum_i \log_2(1 + p_i\lambda_i)$ with water-filling powers $p_i$
    ([MIMO: The SVD and Water-Filling](mimo-svd-waterfilling.md)). For two parallel ULAs in the Fresnel regime, the coupling
    kernel is a chirp in $y_t y_r/(\lambda r)$, whose number of significant singular values is the space–bandwidth product
    $D_tD_r/(\lambda r)$ (Miller).

## Further reading

- A. Hussain et al., "Spatial degrees of freedom in near field MIMO: experimental validation of beamspace perspective," *IEEE Wireless Commun. Lett.*, 2026.
- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- D. A. B. Miller, "Communicating with waves between volumes: evaluating orthogonal spatial channels and limits on coupling strengths," *Appl. Opt.*, vol. 39, no. 11, 2000.
- F. Bohagen, P. Orten and G. E. Øien, "Design of optimal high-rank line-of-sight MIMO channels," *IEEE Trans. Wireless Commun.*, vol. 6, no. 4, 2007.

---

:octicons-arrow-left-24: [Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves](degrees-of-freedom.md) &nbsp;·&nbsp; [Angle Versus Range Multiplexing (LDMA)](range-multiplexing.md) :octicons-arrow-right-24:
