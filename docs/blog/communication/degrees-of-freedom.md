---
title: "Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves"
description: "Why a near-field user lights up many DFT beams at once, how many (about D²cos²θ/(λr)), where that number falls to one, and what a 29 GHz testbed measures."
---

# Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - A near-field wavefront projected on orthogonal **DFT beams**
    - The effective degrees of freedom: beams within 3 dB, **≈ D²cos²θ/(λr)**
    - Why the count falls to **one at the EBRD**
    - Measured: 1 → 4 streams between 2 m and 15 cm at 29 GHz

    **Assumes:** [The EBRD: Where Beamfocusing Ends](ebrd.md), [PW, USW and NUSW: Three Near-Field Channel Models](nf-channel-models.md).

---

## 1. Plane waves as a basis

The N orthogonal DFT beams of a λ/2 linear array are N plane waves spaced $2/N$ apart in $u = \sin\theta$. Any channel can be
written in this basis. A far-field user is one plane wave, so a single beam captures it. A near-field user has a curved
wavefront, and a curved wavefront is a **sum of plane waves**: the phase chirp across the aperture sweeps through a band of
spatial frequencies of width about $D\cos^2\theta/r$. Divide by the beam spacing $\lambda/D$ and the number of beams the user
lights up is

$$
\boxed{\,N_{\rm eff} \approx \frac{D^2\cos^2\theta}{\lambda\, r}\,}
$$

These are the effective spatial degrees of freedom of the link: distinguishable plane waves that each carry part of the user's
energy.

<div class="nf-demo" data-demo="c-dof"></div>

Things to try (256 antennas at 28 GHz):

- **3.4 m, broadside.** 45 beams within 3 dB (rule: 52). The strongest single DFT beam collects only −15.4 dB of what a focused
  beam would: this is the "energy spread" that ruins far-field codebooks and DFT-domain sparsity.
- **2D (2.4 m).** 65 beams, the largest count of the range in which the models hold.
- **Beyond the EBRD.** The counted number falls to one close to the EBRD (50 m here), not at the Rayleigh distance (351 m). The
  rule tails off more slowly and only reaches one at $D^2\cos^2\theta/\lambda = d_F\cos^2\theta/2$.
- **θ = 60°.** Everything scales with $\cos^2\theta$: a quarter of the count.

## 2. What a testbed sees

Hussain et al. measured this at 29 GHz with a 4 × 4 phased-array board as the user and three boards spread over 30 cm as the base
station, each sweeping nine DFT beams, recording all 81 beam pairs. Clusters of beam pairs within 3 dB counted as streams:

| Distance | 200 cm | 55 cm | 35 cm | 15 cm |
|---|---|---|---|---|
| Measured streams | 1 | 2 | 3 | 4 |

The count rises as the user approaches, as the rule predicts, and widely spaced sub-panels deliver it without one large
contiguous array.

## 3. Why it matters

- **For a single user** the extra DoF only help if the user also has several antennas (next post).
- **For estimation**, the spread means a near-field channel is *not* sparse in DFT beams inside the EBRD; it is sparse in a polar
  dictionary.
- **For beam training**, the width of the spread encodes distance, which CI-DFT reads.

??? note "The maths: the DFT projection of a chirp"
    With the Fresnel approximation, the response of element n at position $y_n$ is
    $e^{\,jk(y_n\sin\theta - y_n^2\cos^2\theta/(2r))}$. Its local spatial frequency is
    $u(y) = \sin\theta - y\cos^2\theta/r$, which sweeps $\Delta u = D\cos^2\theta/r$ across the aperture. A DFT beam at $u_m$
    collects energy mainly from the part of the aperture whose local frequency is within $\lambda/D$ of $u_m$ (stationary phase),
    so the number of beams with comparable gain is $\Delta u/(\lambda/D) = D^2\cos^2\theta/(\lambda r)$, and the strongest
    single beam captures roughly $1/N_{\rm eff}$ of the energy.

## Further reading

- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- A. Hussain et al., "Spatial degrees of freedom in near field MIMO: experimental validation of beamspace perspective," *IEEE Wireless Commun. Lett.*, 2026.
- A. Kosasih, Ö. T. Demir, N. Kolomvakis and E. Björnson, "The roles of spatial frequencies and degrees-of-freedom in near-field communications," 2024. [arXiv:2407.07448](https://arxiv.org/abs/2407.07448)
- D. A. B. Miller, "Communicating with waves between volumes: evaluating orthogonal spatial channels and limits on coupling strengths," *Appl. Opt.*, vol. 39, no. 11, 2000.

---

:octicons-arrow-left-24: [Near-Field Boundaries at a Glance](regions-and-boundaries.md) &nbsp;·&nbsp; [Near-Field Line-of-Sight MIMO: Rank, Streams and Capacity](capacity.md) :octicons-arrow-right-24:
