---
title: "Precoding in a 2×2 Toy: Reading the Effective Channel"
description: "Two antennas, two users, real numbers: what MRT, ZF and RZF do to the effective channel HᵀW, worked by hand and draggable."
---

# Precoding in a 2×2 Toy: Reading the Effective Channel

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - A channel you can draw: **two antennas, two users**, real-valued
    - The one matrix that explains precoding: the **effective channel E = HᵀW**
    - MRT, ZF and RZF **worked out by hand** at 10 dB
    - Why MRT can lose to doing nothing when M = K

    **Assumes:** [Linear Precoding: MRT, ZF and RZF](linear-precoders.md).

---

## 1. A channel you can draw

Take the smallest multi-user downlink there is: a base station with **two antennas** and **two single-antenna users**. User k's
channel is a vector $\mathbf h_k$ of two numbers, one per antenna. To keep pictures in a plane, let the numbers be real (complex
channels behave the same way, they just need four dimensions to draw):

$$
\mathbf h_1 = \begin{bmatrix}1\\0.5\end{bmatrix},\qquad \mathbf h_2 = \begin{bmatrix}0.3\\1\end{bmatrix}.
$$

The base station sends $\mathbf x = \mathbf w_1 s_1 + \mathbf w_2 s_2$: data symbol $s_k$ rides on the **beam** $\mathbf w_k$.
User k receives $y_k = \mathbf h_k^T\mathbf x + n_k$. Stack everything into one matrix and the whole story is in

$$
\mathbf y = \underbrace{\mathbf H^T\mathbf W}_{\mathbf E}\,\mathbf s + \mathbf n,\qquad
E_{kj} = \mathbf h_k^T\mathbf w_j .
$$

Row k of **E** is what user k hears; the diagonal entry is its own data, the off-diagonal entry is **leakage** from the other
user's data. Precoding is the art of choosing **W** so that **E** has a big diagonal and a small off-diagonal, with total power
$\|\mathbf W\|_F^2 = 1$ scaled by P.

<div class="nf-demo" data-demo="c-toy"></div>

## 2. The four answers, by hand (P/σ² = 10 dB)

| Precoder | W before normalising | E = HᵀW | SINRs | Sum rate |
|---|---|---|---|---|
| none (antenna k → user k) | **I** | [0.71 0.35; 0.21 0.71] | 3.5, 5.4 dB | 3.84 |
| **MRT** | **H** | [0.82 0.52; 0.52 0.71] | 2.5, 1.3 dB | 2.72 |
| **ZF** | **H**(**H**ᵀ**H**)⁻¹ | [0.56 0; 0 0.56] | 4.9, 4.9 dB | 4.06 |
| **RZF** | **H**(**H**ᵀ**H** + (K/P)**I**)⁻¹ | [0.63 0.10; 0.10 0.61] | 5.6, 5.3 dB | **4.34** |

Read it off the matrix:

- **MRT** makes the diagonal as large as it can (0.82 is the largest entry anywhere) but it also produces the largest leakage
  (0.52). With only two antennas the two beams overlap heavily, and MRT here does *worse than no precoding at all*. MRT pays off
  only when M ≫ K or the SNR is low.
- **ZF** puts exact zeros off the diagonal: $\mathbf w_1 \perp \mathbf h_2$ and $\mathbf w_2 \perp \mathbf h_1$ (the dotted lines
  in the demo). The price is a smaller diagonal, 0.56: each beam is steered partly away from its own user.
- **RZF** stops half way. It accepts a leakage of 0.10 (interference power $P\cdot0.10^2 \approx 0.1$, ten times below the
  noise) and keeps more of the diagonal. That is the best sum rate of the four.

Things to try:

- **Drag h₂ towards h₁.** As the angle shrinks, ZF's diagonal collapses; the next post puts a number on this.
- **Make the two channels orthogonal.** All three precoders coincide: with no overlap there is nothing to trade.
- **SNR −10 dB.** Noise dominates; MRT overtakes ZF. **SNR 30 dB**: RZF becomes ZF.

??? note "The maths: computing W for the toy"
    $\mathbf H^T\mathbf H = \begin{bmatrix}1.25 & 0.8\\ 0.8 & 1.09\end{bmatrix}$, with determinant $1.3625-0.64 = 0.7225$, so

    $$
    \mathbf W_{\rm ZF} \propto \mathbf H(\mathbf H^T\mathbf H)^{-1}
    = \frac{1}{0.7225}\begin{bmatrix}1 & 0.3\\ 0.5 & 1\end{bmatrix}\begin{bmatrix}1.09 & -0.8\\ -0.8 & 1.25\end{bmatrix}
    = \begin{bmatrix}1.176 & -0.588\\ -0.353 & 1.176\end{bmatrix}.
    $$

    Its squared Frobenius norm is 3.235, so after normalisation $\mathbf E = \mathbf I/\sqrt{3.235} = 0.556\,\mathbf I$, and each
    user's SINR is $P\cdot 0.556^2 = 10 \times 0.309 = 3.09$ (4.9 dB). In general ZF gives
    $\mathbf E = \mathbf I/\sqrt{\mathrm{tr}((\mathbf H^T\mathbf H)^{-1})}$: the worse conditioned $\mathbf H^T\mathbf H$, the
    smaller the diagonal.

**Related:** [One Beam, Two Jobs: Pointing at Users, Illuminating Targets](../isac/isac-beamforming.md)

## Further reading

- C. B. Peel, B. M. Hochwald and A. L. Swindlehurst, "A vector-perturbation technique for near-capacity multiantenna multiuser communication, Part I: channel inversion and regularization," *IEEE Trans. Commun.*, vol. 53, no. 1, 2005.
- E. Björnson, M. Bengtsson and B. Ottersten, "Optimal multiuser transmit beamforming: a difficult problem with a simple solution structure," *IEEE Signal Process. Mag.*, vol. 31, no. 4, 2014.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.

---

:octicons-arrow-left-24: [Visibility Regions: When Users See Only Part of the Array](visibility-regions.md) &nbsp;·&nbsp; [The Price of Nulls: MRT, ZF and RZF as Users Get Closer](price-of-nulls.md) :octicons-arrow-right-24:
