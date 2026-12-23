---
title: "OAM Versus MIMO: Capacity, Distance and Alignment"
description: "Capacity versus distance for OAM over circular arrays, MIMO over the same arrays and MIMO over linear arrays of the same span: the aperture, not the helix, sets the capacity."
---

# OAM Versus MIMO: Capacity, Distance and Alignment

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - Capacity of OAM, UCA-MIMO and ULA-MIMO **versus distance**
    - Where multi-stream transmission ends: **d ≈ ka²**
    - A linear array of the same span does **as well or better**

    **Assumes:** [OAM Is a Special Case of MIMO](oam-is-mimo.md).

---

## 1. Same aperture, same capacity

If OAM is MIMO with a particular array and a particular precoder, the fair comparison keeps the **number of antennas and the
aperture** fixed and varies the rest: OAM over circular arrays (fixed DFT processing), MIMO over the same circular arrays (SVD
with water-filling), and MIMO over linear arrays spanning the same width.

<div class="nf-demo" data-demo="w-oamcap"></div>

Things to try (8 + 8 antennas at 28 GHz, 15 cm radius, 20 dB at 10 m):

- **At 2 m.** OAM 67.9, circular-array MIMO 69.4, linear-array MIMO 74.9 b/s/Hz, against 17.1 for one beamformed stream.
  Multiplexing pays off four times over, and the geometry of the array matters less than its size.
- **Beyond ≈ ka² (13 m).** All schemes collapse onto the single-stream curve: one spatial mode is left, whatever its name.
- **Misalignment 3 cm.** At 2 m OAM collapses to 4.1 b/s/Hz, below even a single beamformed stream, while both MIMO curves
  are unchanged: the high modes are the most sensitive to offset.
- **Radius 30 cm.** The multi-stream region extends four times further: capacity follows the aperture.

## 2. A balanced verdict

| | OAM (UCA + DFT) | MIMO (SVD) |
|---|---|---|
| Degrees of freedom | set by aperture and distance | same |
| Capacity, aligned LoS | equal to MIMO | reference |
| Channel estimation | none (fixed FFT) | needed |
| Misalignment, multipath | crosstalk, large loss | adapts |
| Hardware | FFT or Butler matrix | full digital or hybrid |
| Natural niche | fixed short links, near field | everything else |

??? note "The maths: capacities compared"
    With total SNR ρ and channel $\mathbf H$ normalised to a single on-axis link, MIMO capacity is
    $\max\sum_i\log_2(1 + p_i\mu_i)$ with $\mu_i$ the eigenvalues of $\mathbf H^H\mathbf H$ and $\sum p_i = \rho$ (water-filling).
    OAM with equal power and per-mode detection gives
    $\sum_\ell\log_2\!\big(1 + \frac{(\rho/N)|G_{\ell\ell}|^2}{1 + (\rho/N)\sum_{m\ne\ell}|G_{\ell m}|^2}\big)$ with
    $\mathbf G = \mathbf F^H\mathbf H\mathbf F$. When $\mathbf G$ is diagonal and power is equal, the two coincide; water-filling
    adds a little at long range, where few modes are strong.

## Further reading

- O. Edfors and A. J. Johansson, "Is orbital angular momentum (OAM) based radio communication an unexploited area?," *IEEE Trans. Antennas Propag.*, vol. 60, no. 2, 2012.
- Y. Yan et al., "High-capacity millimetre-wave communications with orbital angular momentum multiplexing," *Nat. Commun.*, vol. 5, 4876, 2014.
- D. A. B. Miller, "Communicating with waves between volumes: evaluating orthogonal spatial channels and limits on coupling strengths," *Appl. Opt.*, vol. 39, no. 11, 2000.
- R. Chen, H. Zhou, M. Moretti, X. Wang and J. Li, "Orbital angular momentum waves: generation, detection, and emerging applications," *IEEE Commun. Surveys Tuts.*, vol. 22, no. 2, 2020.

---

:octicons-arrow-left-24: [OAM Is a Special Case of MIMO](oam-is-mimo.md) &nbsp;·&nbsp; [OAM Myths and Facts](oam-myths.md) :octicons-arrow-right-24:
