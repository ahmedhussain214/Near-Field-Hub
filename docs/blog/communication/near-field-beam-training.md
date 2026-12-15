---
title: "Near-Field Beam Training with a Far-Field Sweep (CI-DFT)"
description: "Finding the best near-field beam without sweeping angle and distance: read the distance from how widely a near-field user spreads over the ordinary DFT sweep."
---

# Near-Field Beam Training with a Far-Field Sweep (CI-DFT)

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Beam training: sweep, measure, feed back; overhead = number of beams
    - Exhaustive near-field search: angles × distances (≈ 8× the DFT sweep)
    - **CI-DFT**: the width of the 3 dB angular spread encodes distance
    - Polar-codebook gain at far-field overhead

    **Assumes:** [The Polar Codebook: Sampling Angle and Distance](polar-codebook.md), [Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves](degrees-of-freedom.md).

---

## 1. The overhead problem

In beam training the base station transmits one codeword per slot, the user measures the received power, and feeds back the
best index. With one RF chain the overhead equals the codebook size. A far-field DFT sweep over ±60° needs about 222 slots for
256 antennas. In the near field the best beam also depends on distance, so an exhaustive sweep runs over the whole [polar
codebook](polar-codebook.md): 222 × 8 = 1776 slots. Hierarchical (coarse-then-fine) searches still need about 1250.

## 2. Read the distance from the spread

The idea of CI-DFT (correlative-interferometry DFT) is to keep the far-field sweep and use what earlier methods treat as a
nuisance. A near-field user [spreads over many DFT beams](degrees-of-freedom.md), and the **width** of that spread depends on
$\cos^2\theta/r$:

- **Offline**, once per array: for every point of a polar grid, compute which DFT beams lie within 3 dB of the strongest and store
  this angular spread.
- **Online**: run the ordinary DFT sweep. The user keeps the beams within 3 dB, takes the centre as the angle, and correlates the
  width with the table to get the distance. It feeds back (θ, r), and the base station focuses a near-field beam there.

<div class="nf-demo" data-demo="c-bt"></div>

Things to try (256 antennas, 28 GHz, one RF chain):

- **6 m, 20°.** 22 beams within 3 dB. The best DFT beam is 12.7 dB below a focused beam. CI-DFT estimates 5.99 m, 19.9° and
  reaches −0.97 dB; the exhaustive polar search reaches −0.86 dB, with 1648 slots instead of 221.
- **10 m, broadside.** CI-DFT is within 0.001 dB of perfect focusing; the exhaustive search loses 0.4 dB because the user falls
  between its grid points.
- **3 m, −10°.** 50 beams wide; CI-DFT −1.7 dB, exhaustive search −1.7 dB, best DFT beam −15.7 dB.
- **Beyond the EBRD.** The spread shrinks to one or two beams; CI-DFT and the DFT sweep agree, as they should.

## 3. The result

In the ICC study of Hussain et al. (256 antennas at 28 GHz, users between 3 and 35 m over ±60°), CI-DFT closely matched the
exhaustive polar search and stayed near the perfect-CSI rate, also with amplitude and phase errors, using only the 222 slots of
the far-field sweep: **eight times fewer** than the exhaustive search and fewer than hierarchical training. The far-field sweep is
still detectable everywhere in the near field: a far-field beam loses about 3 dB at the EBRD, but path loss is lower close to the
array.

??? note "The maths: why the width encodes distance"
    In the Fresnel approximation the DFT gains of a user at $(\theta, r)$ are a function of
    $u_m - \sin\theta$ and $\rho = \cos^2\theta/r$ only:

    $$
    g_m = \frac{1}{N^2}\left|\sum_n e^{\,jk\left(y_n(\sin\theta - u_m) - y_n^2\rho/2\right)}\right|^2 .
    $$

    Shifting $\sin\theta$ shifts the pattern across beams without changing its shape, so the centre gives the angle and a
    one-dimensional table of the 3 dB width against ρ gives ρ, hence $r = \cos^2\hat\theta/\hat\rho$. The demo interpolates the
    3 dB crossings between beams so the width is not limited to whole beams.

## Further reading

- A. Hussain et al., "Near-field beam prediction using far-field codebooks in ultra-massive MIMO systems," *Proc. IEEE ICC*, 2025.
- Y. Lu, Z. Zhang and L. Dai, "Hierarchical beam training for extremely large-scale MIMO: from far-field to near-field," *IEEE Trans. Commun.*, 2023.
- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- M. Cui, L. Dai, Z. Wang, S. Zhou and N. Ge, "Near-field rainbow: wideband beam training for XL-MIMO," *IEEE Trans. Wireless Commun.*, vol. 22, no. 6, 2023.

---

:octicons-arrow-left-24: [Near-Field Channel Estimation with a Hybrid Array](near-field-channel-estimation.md) &nbsp;·&nbsp; [Sparse and Modular Arrays: Grating Lobes in Angle and Range](sparse-modular-arrays.md) :octicons-arrow-right-24:
