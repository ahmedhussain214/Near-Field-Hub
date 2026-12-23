---
title: "OAM: Helical Wavefronts and Topological Charge"
description: "A wave whose phase winds ℓ times around its axis carries orbital angular momentum. How a circular array makes one, what it looks like, and why N elements give N modes."
---

# OAM: Helical Wavefronts and Topological Charge

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - The OAM wavefront: phase **e^{iℓφ}**, a **helix** with ℓ turns per wavelength
    - A dark **null on the axis** and a bright ring that grows with |ℓ|
    - Making OAM with a **uniform circular array**: phase 2πℓn/N, and aliasing beyond |ℓ| = N/2

    **Assumes:** [Beyond the Gaussian Beam](structured-beams.md).

---

## 1. A twisted wave

An ordinary beam has flat or gently curved wavefronts. A beam whose phase also depends on the azimuth as $e^{i\ell\varphi}$ has
a wavefront shaped like ℓ intertwined helices. The integer ℓ is the **topological charge**; such a beam carries **orbital angular
momentum (OAM)** of ℓħ per photon (Allen et al., 1992). Because the phase is undefined on the axis, the field must vanish there:
every ℓ ≠ 0 beam has a dark centre surrounded by a bright ring. Beams with different ℓ are orthogonal: integrating
$e^{i(\ell-\ell')\varphi}$ around the axis gives zero.

The simplest radio OAM antenna is a **uniform circular array (UCA)**: N elements on a ring, element n fed with phase
$2\pi\ell n/N$. That is exactly column ℓ of an N-point DFT.

<div class="nf-demo" data-demo="w-helix"></div>

Things to try (28 GHz, 16 elements, 2.5 cm ring):

- **ℓ = 0.** Flat phase, bright centre: an ordinary beam.
- **ℓ = 2.** The colour wheel winds twice around a dark centre. (The extra spiral arms come from the curvature of the spherical
  wavefront at 50 cm.)
- **ℓ = 8 with 16 elements.** |ℓ| = N/2: the ring is sampled too coarsely and the mode aliases. An N-element UCA has exactly N
  distinct modes, ℓ = −N/2+1 … N/2.
- **Ring radius 10 cm.** The elements are more than a wavelength apart and grating lobes fill the plane: the same sampling rule
  as any array.

??? note "The maths: OAM modes of a UCA"
    Element n of the ring sits at angle $\varphi_n = 2\pi n/N$. Feeding it with $w_n = e^{i\ell\varphi_n}$ samples
    the continuous helix $e^{i\ell\varphi}$. In the far field the pattern is $\propto i^{-\ell}J_\ell(ka\sin\theta)e^{i\ell\phi}$:
    the Bessel function of order ℓ vanishes at θ = 0 for ℓ ≠ 0 (the null) and peaks near $ka\sin\theta \approx |\ell|$, so the
    ring opens wider as |ℓ| grows. Since $e^{i(\ell+N)\varphi_n} = e^{i\ell\varphi_n}$, modes ℓ and ℓ + N are identical on the array.

## Further reading

- L. Allen, M. W. Beijersbergen, R. J. C. Spreeuw and J. P. Woerdman, "Orbital angular momentum of light and the transformation of Laguerre-Gaussian laser modes," *Phys. Rev. A*, vol. 45, no. 11, 1992.
- B. Thidé, H. Then, J. Sjöholm, K. Palmer, J. Bergman, T. D. Carozzi, Ya. N. Istomin, N. H. Ibragimov and R. Khamitova, "Utilization of photon orbital angular momentum in the low-frequency radio domain," *Phys. Rev. Lett.*, vol. 99, 087701, 2007.
- R. Chen, H. Zhou, M. Moretti, X. Wang and J. Li, "Orbital angular momentum waves: generation, detection, and emerging applications," *IEEE Commun. Surveys Tuts.*, vol. 22, no. 2, 2020.

---

:octicons-arrow-left-24: [Focusing, Bessel and Airy Beams from One Array](array-beam-shaping.md) &nbsp;·&nbsp; [Why OAM Modes Fade With Distance](oam-divergence.md) :octicons-arrow-right-24:
