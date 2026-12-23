---
title: "OAM Is a Special Case of MIMO"
description: "Between aligned circular arrays the channel is circulant, the DFT diagonalises it, and OAM modes are exactly the MIMO singular vectors. Misalign the arrays and fixed OAM processing collapses while SVD-MIMO adapts."
---

# OAM Is a Special Case of MIMO

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - Circulant channel → **DFT = eigenvectors** → OAM modes = MIMO singular vectors
    - Aligned: **OAM capacity = MIMO capacity**, with no channel estimation
    - Misaligned: **crosstalk** destroys fixed OAM processing; SVD-MIMO keeps the capacity

    **Assumes:** [Why OAM Modes Fade With Distance](oam-divergence.md), [MIMO: The SVD and Water-Filling](../communication/mimo-svd-waterfilling.md).

---

## 1. The punchline first

Radio OAM multiplexing with circular arrays **is MIMO**. The transmitter sends stream ℓ on DFT column ℓ (the OAM mode), the
receiver projects onto the same DFT columns. For coaxial, aligned arrays the channel is circulant, the DFT is its exact
eigenbasis, and the result is identical to SVD-based MIMO over the same antennas: same modes, same gains, same capacity. OAM's
genuine advantage is practical: the "SVD" is a fixed FFT (even an analogue Butler matrix), known in advance, with **no channel
estimation**.

<div class="nf-demo" data-demo="w-circ"></div>

Things to try (8 + 8 elements at 28 GHz, 15 cm rings, 1.5 m, 25 dB):

- **Aligned.** The crosstalk matrix is diagonal; OAM mode gains (bars) coincide with the singular values (dots); OAM and MIMO
  both give 60.1 b/s/Hz against 8.3 for a single link.
- **Shift the receiver by 5 cm.** 83 % of the received power now lands in the wrong modes. Fixed OAM processing collapses to
  2.4 b/s/Hz, while SVD-MIMO, recomputed for the actual channel, still gets 60.2.
- **Distance 10 m.** Most singular values and most OAM gains fade together: the [divergence](oam-divergence.md) limit applies
  to both.

## 2. What to make of it

The debate in the antenna and communication communities (Edfors and Johansson; Tamagnone et al.) settled on this picture:
OAM does not add degrees of freedom beyond MIMO. It is a **structured, CSI-free choice of MIMO precoder** that is optimal for one
geometry, coaxial circular arrays, and degrades outside it. That makes it attractive for fixed, carefully aligned,
short-range links (backhaul, fronthaul, chip-to-chip, data-centre links) and unattractive for mobile users or rich multipath.

??? note "The maths: circulant matrices and the DFT"
    Any N × N circulant matrix $\mathbf H$ (each row a cyclic shift of the one above) is diagonalised by the unitary DFT matrix
    $\mathbf F$: $\mathbf H = \mathbf F\boldsymbol\Lambda\mathbf F^H$ with $\boldsymbol\Lambda = \mathrm{diag}(\lambda_0,\dots,\lambda_{N-1})$.
    Hence $\mathbf F^H\mathbf H\mathbf F = \boldsymbol\Lambda$ (no crosstalk) and the singular values are $|\lambda_\ell|$: OAM
    detection is the SVD. A lateral offset breaks the dependence of $r_{mn}$ on $m - n$ alone, $\mathbf H$ is no longer circulant,
    and $\mathbf F^H\mathbf H\mathbf F$ acquires off-diagonal terms that OAM's per-mode detection treats as interference.

**Related:** [MIMO: The SVD and Water-Filling](../communication/mimo-svd-waterfilling.md)

## Further reading

- O. Edfors and A. J. Johansson, "Is orbital angular momentum (OAM) based radio communication an unexploited area?," *IEEE Trans. Antennas Propag.*, vol. 60, no. 2, 2012.
- M. Tamagnone, C. Craeye and J. Perruisseau-Carrier, "Comment on 'Encoding many channels on the same frequency through radio vorticity: first experimental test'," *New J. Phys.*, vol. 14, 118001, 2012.
- M. Oldoni, F. Spinello, E. Mari, G. Parisi, C. G. Someda, F. Tamburini, F. Romanato, R. A. Ravanelli, P. Coassini and B. Thidé, "Space-division demultiplexing in orbital-angular-momentum-based MIMO radio systems," *IEEE Trans. Antennas Propag.*, vol. 63, no. 10, 2015.
- R. M. Gray, "Toeplitz and circulant matrices: a review," *Found. Trends Commun. Inf. Theory*, vol. 2, no. 3, 2006.

---

:octicons-arrow-left-24: [Why OAM Modes Fade With Distance](oam-divergence.md) &nbsp;·&nbsp; [OAM Versus MIMO: Capacity, Distance and Alignment](oam-vs-mimo-capacity.md) :octicons-arrow-right-24:
