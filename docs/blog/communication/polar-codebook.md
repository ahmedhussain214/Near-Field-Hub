---
title: "The Polar Codebook: Sampling Angle and Distance"
description: "A codebook of near-field beams: angles from the DFT grid, distances from 2D to the EBRD spaced by one 3 dB beam depth, and nothing beyond the EBRD."
---

# The Polar Codebook: Sampling Angle and Distance

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why a near-field codebook needs a **distance** axis
    - Uniform in angle, uniform in **1/r** with beam-depth spacing
    - Stop at the **EBRD**: one far-field codeword per angle beyond it
    - Size: about **7 distances per angle** for a 256-element array

    **Assumes:** [The EBRD: Where Beamfocusing Ends](ebrd.md), [Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves](degrees-of-freedom.md).

---

## 1. Why a second axis

A DFT codebook samples one coordinate, angle. Inside the EBRD a near-field user spreads over many DFT beams
([previous posts](degrees-of-freedom.md)), so neither estimation nor beam training can rely on it. A **polar codebook** samples
both angle and distance: each codeword is a beam focused on one point $(\theta, r)$.

The questions are where to put the distance samples and how many to use. Two facts answer both:

- **Spacing.** The 3 dB focal interval has constant width $2/\text{EBRD}$ in inverse distance. Samples placed uniformly in $1/r$,
  one beam depth apart, meet at their −3 dB points: no gaps, little overlap.
- **Extent.** Beyond the EBRD the beam depth is infinite, so one far-field codeword per angle covers everything up to infinity.
  Sampling further, up to the Rayleigh distance, adds codewords that carry no range information and only raise the coherence.

## 2. The construction

1. Angles from the DFT grid, $u_m = -1 + 2m/N$, within the sector (±60° here).
2. For each angle, start at 2D and place each new distance where the 3 dB interval of the previous one ends.
3. Stop when the next interval would not close (the EBRD at that angle). Add one far-field codeword.

<div class="nf-demo" data-demo="c-polar"></div>

Things to try (256 antennas, 28 GHz):

- **The left panel** is a half-moon: many distances at broadside, fewer toward endfire, where the EBRD shrinks as cos²θ.
- **Size.** 221 angles × up to 10 distances = 1648 codewords, about 7.5 per angle on average. An exhaustive codebook in the
  ICC paper used 222 × 8 = 1776.
- **Right panel.** Neighbouring codewords cross at −3 dB; the largest correlation between neighbours is 0.49 at broadside.
- **512 antennas.** The EBRD grows with D², so the number of distances per angle roughly doubles.

??? note "The maths: codeword positions"
    For angle $\theta$ with $\text{EBRD}(\theta) = \pi D^2\cos^2\theta/(10.92\lambda)$, the distance samples are

    $$
    \frac{1}{r_j} = \frac{1}{2D} - \frac{2j+1}{\text{EBRD}(\theta)}, \qquad j = 0,1,\dots \quad\text{while}\quad \frac{1}{r_j} > \frac{1}{\text{EBRD}(\theta)},
    $$

    so interval j spans $[1/r_j - 1/\text{EBRD},\, 1/r_j + 1/\text{EBRD}]$ in inverse distance, the first one starting at $1/(2D)$.
    The count per angle is about $\text{EBRD}(\theta)/(4D)$. Each codeword is $\mathbf b(\theta, r_j)/\sqrt N$ with
    $b_n = e^{-jk(r_n - r_j)}$; Hussain et al. also multiply it by a taper to lower the axial forelobes. For a planar array the
    same rule applies with the URA beam depth and EBRD.

## Further reading

- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- A. Hussain et al., "Redefining polar boundaries for near-field channel estimation for ultra-massive MIMO antenna array," *IEEE Trans. Wireless Commun.*, 2025.
- M. Cui and L. Dai, "Channel estimation for extremely large-scale MIMO: far-field or near-field?," *IEEE Trans. Commun.*, vol. 70, no. 4, 2022.
- A. Hussain et al., "Near-field beam prediction using far-field codebooks in ultra-massive MIMO systems," *Proc. IEEE ICC*, 2025.

---

:octicons-arrow-left-24: [Angle Versus Range Multiplexing (LDMA)](range-multiplexing.md) &nbsp;·&nbsp; [Near-Field Channel Estimation with a Hybrid Array](near-field-channel-estimation.md) :octicons-arrow-right-24:
