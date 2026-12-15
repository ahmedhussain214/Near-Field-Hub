---
title: "The EBRD: Where Beamfocusing Ends"
description: "The effective beamfocusing Rayleigh distance: the farthest focus at which a beam still has a finite 3 dB depth, about d_F cos²θ/7 for a ULA and d_F/10 for a square array."
---

# The EBRD: Where Beamfocusing Ends

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Beam depth: the 3 dB interval **F_min … F_max** around a focus F
    - Why the far edge runs to infinity at the **EBRD**
    - **EBRD ≈ d_F cos²θ / 7** (ULA) and **d_F / 10** (square array)
    - Why the EBRD, not d_F, is where near-field gains live

    **Assumes:** [The Rayleigh Distance and the Effective Rayleigh Distance](rayleigh-distance.md).

---

## 1. Focusing has a depth, and a limit

A beam focused at distance F along direction θ has a **3 dB depth**: the range of distances along the beam that receive at
least half the peak power ([Beam Depth](../introduction/beam-depth.md)). The depth grows with $F^2$. At one focal distance the far
edge of the interval moves to infinity, and from there on the beam can steer but no longer focus in range. That focal distance
is the **effective beamfocusing Rayleigh distance** (EBRD). For a ULA,

$$
\boxed{\,\text{EBRD} = \frac{\pi D^2\cos^2\theta}{10.92\,\lambda} \approx 0.144\,d_F\cos^2\theta \approx \frac{d_F\cos^2\theta}{7}\,}
$$

and for a square planar array on broadside the Primer gives the same behaviour with the limit at $d_{FA}/10$.

<div class="nf-demo" data-demo="c-ebrd"></div>

Things to try (256 antennas at 28 GHz: d_F = 351 m, EBRD = 50.5 m):

- **F = 5 m.** 3 dB interval 4.52 … 5.61 m (closed form 4.56 … 5.57 m): a 1.1 m deep spot.
- **F = 17.6 m.** 12.9 … 27.0 m: the depth (14 m) grew 13 times for 3.5 times the distance, and the spot is lopsided, longer
  behind the focus than in front.
- **F = 70 m, beyond the EBRD.** 28.7 m … ∞. The gain never drops by 3 dB behind the focus: this is a steered beam.
- **θ = 45°.** The EBRD halves (cos²45° = 0.5) to 25 m.
- **Left panel.** The shaded funnel opens to infinity at the EBRD, well before both $R_{\rm eff}$ and $d_F$.

## 2. Why the EBRD matters more than d_F

Between the EBRD and the Rayleigh distance the wavefront is still curved, so formally the user is in the near field. But every
beam there has infinite depth, so:

- users at the same angle and different distances **cannot be separated** (no range multiplexing, no LDMA);
- a polar codebook needs **no distance samples** beyond the EBRD, and one far-field beam per angle suffices;
- the line-of-sight channel to a single user is essentially **rank one**.

The gains people associate with the near field (range multiplexing, polar sparsity, extra degrees of freedom) exist only inside
the EBRD. For the 256-element array that is 50 m, not 351 m. Off broadside it shrinks further, so the beamfocusing region is a
half-moon in front of the array.

??? note "The maths: depth of focus"
    Along the beam, the linear phase cancels and the gain is a Fresnel integral of
    $\beta = \frac{\pi D^2\cos^2\theta}{\lambda}\left|\frac1r - \frac1F\right|$, which falls to one half at $\beta \approx 10.92$.
    With $\text{EBRD} = \frac{\pi D^2\cos^2\theta}{10.92\lambda}$ the 3 dB interval is

    $$
    F_{\min} = \frac{F}{1 + F/\text{EBRD}},\qquad
    F_{\max} = \begin{cases}\dfrac{F}{1 - F/\text{EBRD}} & F < \text{EBRD}\\[4pt] \infty & F \ge \text{EBRD}\end{cases},\qquad
    \text{BD}_{3\text{dB}} = \frac{2F^2\,\text{EBRD}}{\text{EBRD}^2 - F^2}.
    $$

    For a square planar array of N elements of diagonal D, the Primer's version is, with $d_{FA} = N\,2D^2/\lambda$ and
    $F < d_{FA}/10$,

    $$
    F_{\min} = \frac{d_{FA}F}{d_{FA} + 10F},\qquad F_{\max} = \frac{d_{FA}F}{d_{FA} - 10F},\qquad
    \text{BD}_{3\text{dB}} = \frac{20\,d_{FA}F^2}{d_{FA}^2 - 100F^2}.
    $$

    At $F = d_{FA}/10$ the lower limit is $d_{FA}/20$ and the upper one is infinite. Hussain et al. give the EBRD of a general
    rectangular array as $d_F/(8\alpha_{3\text{dB}})$ on broadside, with $\alpha_{3\text{dB}} \approx 1.25$ for a square, the
    same tenth.

## Further reading

- E. Björnson, Ö. T. Demir and L. Sanguinetti, "A primer on near-field beamforming for arrays and reconfigurable intelligent surfaces," *Proc. Asilomar Conf. Signals, Systems, and Computers*, 2021. [arXiv:2110.06661](https://arxiv.org/abs/2110.06661)
- A. Kosasih, Ö. T. Demir and E. Björnson, "Finite beam depth analysis for large arrays," *IEEE Trans. Wireless Commun.*, 2024.
- A. Hussain et al., "Redefining polar boundaries for near-field channel estimation for ultra-massive MIMO antenna array," *IEEE Trans. Wireless Commun.*, 2025.
- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- P. Ramezani and E. Björnson, "Near-field beamforming and multiplexing using extremely large aperture arrays," in *Fundamentals of 6G Communications and Networking*, Springer, 2023. [arXiv:2209.03082](https://arxiv.org/abs/2209.03082)

---

:octicons-arrow-left-24: [The Rayleigh Distance and the Effective Rayleigh Distance](rayleigh-distance.md) &nbsp;·&nbsp; [Near-Field Boundaries at a Glance](regions-and-boundaries.md) :octicons-arrow-right-24:
