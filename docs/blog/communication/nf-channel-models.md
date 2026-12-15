---
title: "PW, USW and NUSW: Three Near-Field Channel Models"
description: "The plane-wave, uniform spherical-wave and non-uniform spherical-wave channel models: their equations, what each one ignores, and where each one fails."
---

# PW, USW and NUSW: Three Near-Field Channel Models

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The three models side by side: **PW**, **USW**, **NUSW**
    - What each model gets wrong: phase (PW) or amplitude (USW)
    - Why the PW model breaks energy conservation for very large arrays
    - Which model to use for which question

    **Assumes:** [Spectral Efficiency and Power Scaling Laws](massive-mimo-scaling.md).

---

## 1. One channel, three levels of approximation

Parts 1–4 used the far-field channel: one complex gain per antenna, with a phase that changes linearly across the array. That
is an approximation of the **exact** free-space channel. Put a single-antenna user at distance $r$ and angle $\theta$ from the
centre of an N-element array, with antenna n at position $y_n$ along the array. Its distance to the user is

$$
r_n = \sqrt{r^2 + y_n^2 - 2 r y_n \sin\theta},
$$

and the three models differ only in what they keep from $r_n$:

| Model | Channel to antenna n, $h_n$ | Amplitude | Phase | Depends on |
|---|---|---|---|---|
| **NUSW** (non-uniform spherical wave) | $\dfrac{\lambda}{4\pi r_n}\, e^{-j\frac{2\pi}{\lambda} r_n}$ | different per antenna | exact | angle and distance |
| **USW** (uniform spherical wave) | $\dfrac{\lambda}{4\pi r}\, e^{-j\frac{2\pi}{\lambda} r_n}$ | common | exact | angle and distance |
| **PW** (plane wave) | $\dfrac{\lambda}{4\pi r}\, e^{-j\frac{2\pi}{\lambda}(r - y_n\sin\theta)}$ | common | linear in $y_n$ | angle only |

The **PW** model is what every textbook steering vector, DFT codebook and Part 4 precoder assumed. **USW** fixes the phase but
keeps one amplitude, which is what most near-field beamfocusing and polar-codebook papers use, often with the second-order
(Fresnel) phase from [Array Response Vectors](../introduction/array-response-vectors.md). **NUSW** is the free-space
reference. Real antennas add an element pattern and, for planar elements, a projected-area and polarisation factor on top of
NUSW, but they do not change the conclusions below.

## 2. See where each one breaks

<div class="nf-demo" data-demo="c-nfmodels"></div>

Things to try (256 antennas at 28 GHz: D = 1.37 m, d_F = 351 m):

- **Defaults** (6.2 m, θ = 20°). Amplitudes differ by only 0.65 dB across the array, so the USW beam matches the exact channel
  (1.000). The PW phase is wrong by more than 6π at the edges, and a PW beam captures **4 %** of the power. Inside the near field,
  the phase is the problem, not the amplitude.
- **Move the user close (0.65 m, θ = 0).** Amplitudes now differ by 3.25 dB and USW drops to 0.987: amplitude starts to matter
  only within about one aperture of the array.
- **Move the user beyond d_F.** The PW phase error falls below π/8 and all three models agree.
- **The bottom-right panel.** At a fixed user position, keep adding antennas. The PW/USW prediction (dashed) grows forever,
  proportional to N. The exact received power saturates once the array is a few times wider than the user distance: the far
  antennas are far away and see the user at a grazing angle.

## 3. Which model for which question

| Question | Model needed |
|---|---|
| Beam steering, DFT codebooks, far-field users | PW |
| Beamfocusing, range resolution, polar codebooks, near-field estimation | USW (exact or Fresnel phase) |
| Received power or SNR within about 2D of the array; scaling laws as N → ∞ | NUSW |

The boundaries between these rows are the subject of the rest of Part 5: [1.2D and 2D](amplitude-boundaries.md) for the
amplitude, the [Rayleigh distance](rayleigh-distance.md) for the phase, and the [EBRD](ebrd.md) for beamfocusing.

??? note "The maths: why the PW model breaks energy conservation"
    With the PW (or USW) model, the received power is $N\left(\frac{\lambda}{4\pi r}\right)^2$: it grows linearly in N, without
    limit. For a large enough array it exceeds the transmitted power, which is impossible. With NUSW and a λ/2-spaced ULA on
    broadside,

    $$
    \sum_n \left(\frac{\lambda}{4\pi r_n}\right)^2 \;\approx\; \frac{1}{d}\int_{-D/2}^{D/2}\frac{\lambda^2}{16\pi^2 (r^2+y^2)}\,dy
    \;=\; \frac{\lambda^2}{8\pi^2 d\, r}\arctan\frac{D}{2r},
    $$

    which grows like N while $D \ll r$ and saturates at $\lambda^2/(16\pi d r)$ once $D \gg r$. For planar arrays the same
    saturation happens; with the projected-area factor, an infinitely large plane collects at most half the radiated power, and less once
    polarisation is included.
    Massive-MIMO scaling laws (Part 4) assume the PW regime $D \ll r$; they stop holding once the array is a few times larger than
    the user distance.

## Further reading

- E. Björnson, Ö. T. Demir and L. Sanguinetti, "A primer on near-field beamforming for arrays and reconfigurable intelligent surfaces," *Proc. Asilomar Conf. Signals, Systems, and Computers*, 2021. [arXiv:2110.06661](https://arxiv.org/abs/2110.06661)
- H. Lu and Y. Zeng, "Communicating with extremely large-scale array/surface: unified modelling and performance analysis," *IEEE Trans. Wireless Commun.*, 2022. [arXiv:2104.13162](https://arxiv.org/abs/2104.13162)
- E. Björnson and L. Sanguinetti, "Power scaling laws and near-field behaviors of massive MIMO and intelligent reflecting surfaces," *IEEE Open J. Commun. Soc.*, 2020.
- P. Ramezani and E. Björnson, "Near-field beamforming and multiplexing using extremely large aperture arrays," in *Fundamentals of 6G Communications and Networking*, Springer, 2023. [arXiv:2209.03082](https://arxiv.org/abs/2209.03082)

---

:octicons-arrow-left-24: [Spectral Efficiency and Power Scaling Laws](massive-mimo-scaling.md) &nbsp;·&nbsp; [The Reactive Near Field: λ/2π and 0.62√(D³/λ)](reactive-near-field.md) :octicons-arrow-right-24:
