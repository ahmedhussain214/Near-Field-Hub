---
title: "The Rayleigh Distance and the Effective Rayleigh Distance"
description: "The classical 2D²/λ from a π/8 phase error, its cos²θ angle dependence, the array version N·d_F, and the effective Rayleigh distance 0.367 d_F cos²θ defined by beamforming gain."
---

# The Rayleigh Distance and the Effective Rayleigh Distance

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **d_F = 2D²/λ**: the π/8 phase-error criterion and what it costs in gain
    - Why the boundary shrinks off broadside as **cos²θ**
    - The **effective Rayleigh distance** 0.367 d_F cos²θ, defined by gain loss
    - Array of N elements: **d_FA = N·d_F**

    **Assumes:** [PW, USW and NUSW: Three Near-Field Channel Models](nf-channel-models.md), [1.2D, 2D and the Uniform-Power Distance](amplitude-boundaries.md).

---

## 1. The classical boundary

The plane-wave model drops the quadratic term $\frac{y^2\cos^2\theta}{2r}$ of the distance. At the array edge, $y = D/2$, the
resulting phase error is $\frac{\pi D^2\cos^2\theta}{4\lambda r}$. Allowing at most π/8:

$$
\boxed{\,d_F = \frac{2D^2}{\lambda}\,}\quad\text{(broadside)},\qquad d_F(\theta) = \frac{2D^2\cos^2\theta}{\lambda}.
$$

D is the largest dimension of the array (the diagonal of a planar array). The Rayleigh (or Fraunhofer) distance grows with the
**square** of the aperture and **linearly** with frequency. A 0.75 × 0.45 m panel at 3.5 GHz has $d_F \approx 18$ m; a
0.5 × 0.5 m panel at 15 GHz has 50 m; a 1.37 m ULA at 28 GHz has 351 m.

An array of N identical elements, each of diagonal D, has diagonal $D\sqrt N$ when it is square, so its Rayleigh distance is
$d_{FA} = 2(D\sqrt N)^2/\lambda = N\,d_F$: N times that of one element.

## 2. What π/8 costs, and a gain-based alternative

The π/8 criterion is a convention. What a communication engineer cares about is the **gain** a far-field (plane-wave) beam
achieves on the true channel. Cui and Dai defined the **effective Rayleigh distance** as the distance beyond which this gain
loss is at most Δ. For a loss of Δ = 5 % in normalised amplitude (90 % in power), it is

$$
R_{\rm eff} \approx 0.367\,\cos^2\theta\,\frac{2D^2}{\lambda}.
$$

<div class="nf-demo" data-demo="c-rayleigh"></div>

Things to try (256 antennas at 28 GHz):

- **The map.** The gain depends on distance and angle only through $r/(d_F\cos^2\theta)$: every contour has the same arch shape
  as the white d_F cos²θ curve.
- **Broadside, 90 % power.** The far-field beam keeps 90 % beyond 130 m = 0.37 d_F, the effective Rayleigh distance. At d_F
  itself it keeps 0.99: the π/8 criterion is cautious by a factor of almost three.
- **−3 dB.** The far-field beam loses half its power only inside 0.15 d_F. That is close to the EBRD of the
  [next post](ebrd.md); the same Fresnel integral sets both.
- **0.99 power** needs 1.2 d_F, beyond the classical boundary.

## 3. Which distance to quote

| Question | Distance |
|---|---|
| Is the planar-wavefront model accurate to π/8? | $d_F\cos^2\theta$ |
| Does a far-field codebook lose more than 10 % of the power? | $R_{\rm eff} = 0.367\,d_F\cos^2\theta$ |
| Can the array focus in range at all? | the [EBRD](ebrd.md), about $d_F\cos^2\theta/7$ for a ULA |

??? note "The maths: the gain of a far-field beam as a Fresnel integral"
    For a large ULA, the normalised gain of the plane-wave beam on the USW channel is

    $$
    \mu(r,\theta) = \left|\frac{1}{N}\sum_n e^{\,j\frac{\pi}{\lambda}\frac{y_n^2\cos^2\theta}{r}}\right|
    \approx \left|\frac{1}{\beta}\int_0^{\beta} e^{-j\frac{\pi}{2}t^2}dt\right|,\qquad
    \beta^2 = \frac{D^2\cos^2\theta}{2\lambda r}.
    $$

    It depends on $r$ and θ only through $\beta$. Setting $\mu = 1-\Delta$ gives $\beta_\Delta$, and
    $R_{\rm eff} = \frac{1}{4\beta_\Delta^2}\,\cos^2\theta\,\frac{2D^2}{\lambda}$. For Δ = 5 %, $\beta_\Delta \approx 0.826$ and
    the factor is 0.367. At $d_F$ ($\beta^2 = 1/4$) the gain is 0.99 in power.

## Further reading

- M. Cui and L. Dai, "Near-field wideband beamforming for extremely large antenna arrays," *IEEE Trans. Wireless Commun.*, 2024. [arXiv:2109.10054](https://arxiv.org/abs/2109.10054)
- E. Björnson, Ö. T. Demir and L. Sanguinetti, "A primer on near-field beamforming for arrays and reconfigurable intelligent surfaces," *Proc. Asilomar Conf. Signals, Systems, and Computers*, 2021. [arXiv:2110.06661](https://arxiv.org/abs/2110.06661)
- M. Cui, Z. Wu, Y. Lu, X. Wei and L. Dai, "Near-field MIMO communications for 6G: fundamentals, challenges, potentials, and future directions," *IEEE Commun. Mag.*, vol. 61, no. 1, 2023.
- K. T. Selvan and R. Janaswamy, "Fraunhofer and Fresnel distances: unified derivation for aperture antennas," *IEEE Antennas Propag. Mag.*, vol. 59, no. 4, 2017.

---

:octicons-arrow-left-24: [1.2D, 2D and the Uniform-Power Distance](amplitude-boundaries.md) &nbsp;·&nbsp; [The EBRD: Where Beamfocusing Ends](ebrd.md) :octicons-arrow-right-24:
