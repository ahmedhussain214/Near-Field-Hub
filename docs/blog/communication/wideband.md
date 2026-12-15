---
title: "Wideband Hybrid Arrays: Beam Split and How Many RF Chains"
description: "Frequency-flat phase shifters focus each frequency somewhere else (beam split, in angle and range). How many RF chains restore the full gain, for sub-connected and fully connected arrays."
---

# Wideband Hybrid Arrays: Beam Split and How Many RF Chains

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Beam split**: focal angle and range drift across the band
    - Sub-connected arrays: more chains = shorter subarrays = wider instantaneous bandwidth
    - Fully connected arrays: chains ≈ **α = W·(longest − shortest path)/c**
    - Beyond about 10 L, the count depends only on angle, as in the far field

    **Assumes:** [Types of Precoders: Linear, Nonlinear and Hybrid](precoder-types.md), [The EBRD: Where Beamfocusing Ends](ebrd.md).

---

## 1. Phase shifters do not follow frequency

A phase shifter applies one phase at every frequency, but the propagation phase $2\pi f r_n/c$ grows with frequency. An analog
beam set at the carrier is misaligned at the band edges. In the far field the beam drifts in angle (**beam squint**,
$\sin\theta_f = \sin\theta_0/(1+\delta)$ with $\delta = (f - f_c)/f_c$). In the near field it also drifts in range: the focal
distance scales by $(1+\delta)\cos^2\theta_f/\cos^2\theta_0$. Together this is **beam split**. True-time delays would fix it,
but long delay ranges are costly and lossy at mmWave. The practical lever is the number of RF chains: the digital stage is
frequency-selective and can correct what the analog beams span.

## 2. Two architectures, two counts

- **Sub-connected.** Each chain drives a contiguous subarray. Subarrays are shorter, so each has a wider instantaneous bandwidth
  (about $0.886\,c/(L_k\sin\varphi_k)$ in angle and $7\,c\,r_k/(L_k^2\cos^2\varphi_k)$ in range). The count is the smallest
  partition whose worst subarray still covers W.
- **Fully connected.** Every chain reaches every element. The best K analog beams span the top-K eigenvectors of the band's
  space-frequency correlation matrix, and those eigenvalues have a step profile with about

  $$
  \alpha = \frac{W\,(d_{\max} - d_{\min})}{c}
  $$

  large ones, where $d_{\max}$ and $d_{\min}$ are the longest and shortest paths from the focus to the aperture.

<div class="nf-demo" data-demo="c-wb"></div>

Things to try (256 elements at 28 GHz, L = 1.37 m, W = 3 GHz):

- **Focus at 10 L, 60°, one chain.** The band edges lose 53 dB: the beam has moved away. **K = 8 sub-connected:** −10 dB at the
  edges. The count needed is **16 sub-connected** or **12 fully connected** chains (α = 11.8).
- **The bottom panel.** The five frequencies focus at different angles and distances: beam split, to scale.
- **Far, near endfire (80°).** 14 fully connected chains (α = 13.5 ≈ W L sin φ/c, the far-field count).
- **Very close (0.37 L, 40°).** α ≈ 6.9: close to the array the path spread tends to half the aperture, an angle-independent floor
  at half the endfire far-field value.

## 3. The practical message

Fully connected arrays need fewer chains than sub-connected ones at every angle, at the cost of a much larger phase-shifter
network. Beyond a focal distance of about 10 L, the near-field count depends only on the angle, as in the far field: an array
dimensioned for far-field coverage needs no extra chains when a user moves into its near field, and with known user positions only
the required chains need to be powered.

??? note "The maths: the fully connected count"
    With analog combiner $\mathbf W_a$ (orthonormal columns) and per-subcarrier digital matched filtering, the band-averaged gain is
    $\operatorname{tr}(\mathbf W_a^{\mathsf H}\mathbf B\mathbf W_a)$ with $\mathbf B = \frac1W\int \mathbf a(f)\mathbf a(f)^{\mathsf H}df$.
    By Ky Fan's principle its maximum over K columns is the sum of the K largest eigenvalues of $\mathbf B$. For a uniform band,
    $[\mathbf B]_{mn} = e^{-jk_c(r_m - r_n)}\,\mathrm{sinc}\!\big(W(r_m - r_n)/c\big)$, a sinc kernel in path-length differences
    whose eigenvalues (Landau–Widom) are close to N/α for about α indices and close to zero beyond. The demo computes them on 96
    points across the aperture (a Nyström approximation, which preserves the eigenvalue profile).

## Further reading

- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- M. Cui and L. Dai, "Near-field wideband beamforming for extremely large antenna arrays," *IEEE Trans. Wireless Commun.*, 2024. [arXiv:2109.10054](https://arxiv.org/abs/2109.10054)
- H. J. Landau and H. Widom, "Eigenvalue distribution of time and frequency limiting," *J. Math. Anal. Appl.*, vol. 77, 1980.
- J. Tan and L. Dai, "Delay-phase precoding for THz massive MIMO with beam split," *Proc. IEEE GLOBECOM*, 2019.

---

:octicons-arrow-left-24: [Nulling a Near-Field Jammer (PINNS-Net)](jammer-nulling.md) &nbsp;·&nbsp; [Visibility Regions: When Users See Only Part of the Array](visibility-regions.md) :octicons-arrow-right-24:
