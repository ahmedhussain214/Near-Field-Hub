---
title: "Near-Field Boundaries at a Glance"
description: "Every near-field boundary of one array on one distance axis: λ/2π, 0.62√(D³/λ), 1.2D, the uniform-power distance, 2D, the EBRD, the effective Rayleigh distance and 2D²/λ."
---

# Near-Field Boundaries at a Glance

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - All boundaries on one logarithmic axis, for any array and carrier
    - Five regions: reactive, amplitude + curvature, **beamfocusing**, steer-only, far field
    - When an array has no beamfocusing region at all
    - Which boundary answers which question

    **Assumes:** [The Reactive Near Field: λ/2π and 0.62√(D³/λ)](reactive-near-field.md), [1.2D, 2D and the Uniform-Power Distance](amplitude-boundaries.md), [The Rayleigh Distance and the Effective Rayleigh Distance](rayleigh-distance.md), [The EBRD: Where Beamfocusing Ends](ebrd.md).

---

## 1. One axis, eight boundaries

The previous posts each answered one question. Here they are together:

| Boundary | Formula | Question it answers |
|---|---|---|
| λ/2π | $\lambda/2\pi$ | Is stored energy larger than radiated energy (one small element)? |
| 0.62√(D³/λ) | $0.62\sqrt{D^3/\lambda}$ | Classical inner Fresnel bound (pessimistic for large arrays) |
| 1.2D | $1.2D$ | Is the Fresnel (second-order) phase accurate? |
| UPD | $\approx 1.5D$ for Γ_th = 0.9 on broadside | Does every antenna receive at least 90 % of the strongest antenna's power? |
| 2D | $2D$ | Can I ignore amplitude differences (USW model)? |
| EBRD | $\approx d_F\cos^2\theta/7$ (ULA), $d_F/10$ (square) | Can the array focus in range? |
| $R_{\rm eff}$ | $0.367\,d_F\cos^2\theta$ | Does a far-field beam lose more than 10 % of the power? |
| $d_F$ | $2D^2/\lambda$ | Is the plane-wave phase accurate to π/8? |

<div class="nf-demo" data-demo="c-bmap"></div>

Things to try:

- **Gigantic MIMO, 15 GHz, 0.5 × 0.5 m.** d_F = 50 m, but the beamfocusing region is only about 0.85 … 5 m. From 5 to
  50 m the wavefront is curved, yet the array can only steer.
- **5G mid-band panel, 3.5 GHz.** d_F = 18 m, but the EBRD (1.8 m) is barely beyond 2D (1.75 m). Today's panels have
  essentially **no** beamfocusing region.
- **5G mmWave panel, 39 GHz.** d_F = 2.7 m and a beamfocusing region of 12 … 27 cm: near-field only for a phone held to the
  panel.
- **Shrink the aperture** until the warning appears. A ULA needs EBRD > 1.2D, i.e. $D \gtrsim 4.2\lambda$ on broadside; a square
  array, $D \gtrsim 6\lambda$.
- **Increase the angle.** Everything that scales with d_F shrinks as cos²θ; the 1.2D and 2D boundaries do not.

## 2. Five regions

1. **Reactive** (below λ/2π): stored energy. Only mutual coupling and very-short-range links.
2. **Amplitude + curvature** (up to 1.2D): every antenna sees a different amplitude and the Fresnel phase is inaccurate. Use NUSW.
3. **Beamfocusing** (1.2D to the EBRD): finite beam depth, range multiplexing, polar codebooks. Use USW.
4. **Spherical, steer only** (EBRD to d_F): curved wavefront, but beams have infinite depth. Far-field codebooks work almost
   perfectly beyond $R_{\rm eff}$.
5. **Far field** (beyond d_F): plane waves.

For MIMO links between two arrays the boundaries involve both apertures. The distance at which the effective number of
spatial streams of a line-of-sight link falls to one is close to $D_tD_r/\lambda$, which Part 6 returns to.

## Further reading

- E. Björnson, Ö. T. Demir and L. Sanguinetti, "A primer on near-field beamforming for arrays and reconfigurable intelligent surfaces," *Proc. Asilomar Conf. Signals, Systems, and Computers*, 2021. [arXiv:2110.06661](https://arxiv.org/abs/2110.06661)
- M. Cui and L. Dai, "Near-field wideband beamforming for extremely large antenna arrays," *IEEE Trans. Wireless Commun.*, 2024. [arXiv:2109.10054](https://arxiv.org/abs/2109.10054)
- H. Lu and Y. Zeng, "Communicating with extremely large-scale array/surface: unified modelling and performance analysis," *IEEE Trans. Wireless Commun.*, 2022. [arXiv:2104.13162](https://arxiv.org/abs/2104.13162)
- A. Kosasih, Ö. T. Demir and E. Björnson, "Finite beam depth analysis for large arrays," *IEEE Trans. Wireless Commun.*, 2024.
- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- P. Ramezani and E. Björnson, "Near-field beamforming and multiplexing using extremely large aperture arrays," in *Fundamentals of 6G Communications and Networking*, Springer, 2023. [arXiv:2209.03082](https://arxiv.org/abs/2209.03082)

---

:octicons-arrow-left-24: [The EBRD: Where Beamfocusing Ends](ebrd.md) &nbsp;·&nbsp; [Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves](degrees-of-freedom.md) :octicons-arrow-right-24:
