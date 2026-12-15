---
title: "Nulling a Near-Field Jammer (PINNS-Net)"
description: "Axial sidelobes let a co-angular jammer in. Detect it, locate it in angle and range, and place a deep null with amplitude-only weights while keeping the focus on the user."
---

# Nulling a Near-Field Jammer (PINNS-Net)

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - How jammers and eavesdroppers enter through **lateral and axial sidelobes**
    - Detect (CFAR), locate (polar-codebook OMP + refinement), then null
    - **Amplitude-only** nulling with one RF chain
    - PINNS-Net: a physics-informed network that maps locations to amplitudes

    **Assumes:** [Near-Field Sidelobes: Lateral, Axial and How to Suppress Both](near-field-sidelobes.md), [The Polar Codebook: Sampling Angle and Distance](polar-codebook.md).

---

## 1. Sidelobes are a security problem

A focused beam confines energy in angle and range, which is good for security, but its sidelobes leak in both. For a ULA focused
on a user at 4 m, an eavesdropper on a lateral sidelobe collects −17.6 dB, while a jammer on the beam axis at 2.6 m sits on the
first forelobe, only about −8.8 dB down, and injects interference straight into the user's beam. Far-field windows do not lower
the axial sidelobes ([previous post](near-field-sidelobes.md)), and spread-spectrum methods cost bandwidth.

## 2. The pipeline

1. **Detect.** A cell-averaging CFAR detector on the received spectrum flags the jammer.
2. **Locate.** With one RF chain, beam-sweep Q measurements; OMP on the [polar codebook](polar-codebook.md) gives a coarse
   (θ, r), refined by alternating golden-section searches in angle and range.
3. **Null.** Keep the phases matched to the user (so the focus stays) and choose the element **amplitudes** in [0, 1] (cheap
   attenuators) to place a deep null over the jammer's uncertainty window.

<div class="nf-demo" data-demo="c-jam"></div>

Things to try (128-element ULA at 15 GHz, user at 4 m; here the amplitudes come from projected gradient descent):

- **Jammer at 2.6 m on the axis.** −8.9 dB with uniform amplitudes, **−47.8 dB** after optimisation over a ±2 % window. The array
  gain toward the user drops by 5.3 dB, an SNR loss of 1.6 dB.
- **Jammer at 8 m (behind the user).** −8.8 → −44.7 dB.
- **Jammer 1° off, at the user's range, ±5 % window.** Only −6.2 → −9.4 dB, at a 19 dB loss toward the user: a jammer inside the
  user's own focal spot cannot be nulled without nulling the user.

## 3. Why a network

The amplitude problem is non-convex. Evolutionary solvers must be rerun whenever the user or jammer moves, and a lookup table of
solutions grows exponentially with the location parameters. **PINNS-Net** learns the map from (user range, user angle, jammer
range, jammer angle) to amplitudes offline: Fourier-feature inputs, a convolutional decoder to array size, a coordinate map of the
element positions, and a sigmoid output. Its loss is computed from the array response itself (null depth over the jammer window,
smooth peak-sidelobe terms on both cuts, minus the mainlobe gain), so it needs **no labelled weights**. Hussain et al. report null
depths below −50 dB for every planar geometry they tested, with lower peak and integrated sidelobes in angle and range than the
untapered pattern.

??? note "The maths: amplitude-only nulling"
    With $w_n = b_n e^{j\varphi_n}$, $\varphi_n$ matched to the user and $z_n(\mathbf p) = e^{-j\varphi_n}h_n(\mathbf p)$, the gain
    toward a point $\mathbf p$ relative to the user is $G(\mathbf p) = |\sum_n b_n z_n(\mathbf p)|^2 / (\sum_n b_n)^2$. The demo
    minimises the average of $G$ over a 3 × 3 grid of points around the estimated jammer location, subject to $0 \le b_n \le 1$,
    with normalised projected gradient steps

    $$
    \frac{\partial G}{\partial b_n} = \frac{2\,\Re\{z_n^* S_z\}}{S_b^2} - \frac{2|S_z|^2}{S_b^3},\qquad
    S_z = \sum_m b_m z_m,\ S_b = \sum_m b_m .
    $$

## Further reading

- A. Hussain, "Near-field beamfocusing: beam pattern analysis and joint axial–lateral sidelobe suppression," KAUST PhD thesis, Ch. 4.
- A. Hussain et al., "Near-field tapering with Slepian window: balancing the range–angle sidelobe trade-off," 2025. [arXiv:2511.12733](https://arxiv.org/abs/2511.12733)
- A. Hussain et al., "Redefining polar boundaries for near-field channel estimation for ultra-massive MIMO antenna array," *IEEE Trans. Wireless Commun.*, 2025.
- M. Tancik et al., "Fourier features let networks learn high frequency functions in low dimensional domains," *Proc. NeurIPS*, 2020.

---

:octicons-arrow-left-24: [Near-Field Sidelobes: Lateral, Axial and How to Suppress Both](near-field-sidelobes.md) &nbsp;·&nbsp; [Wideband Hybrid Arrays: Beam Split and How Many RF Chains](wideband.md) :octicons-arrow-right-24:
