---
title: "The Price of Nulls: MRT, ZF and RZF as Users Get Closer"
description: "Two equal users at angle ψ: ZF loses 1/(1−ρ²) in power, MRT is capped at 1/ρ² by interference, and RZF follows whichever is better."
---

# The Price of Nulls: MRT, ZF and RZF as Users Get Closer

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Correlation between users, **ρ = cos ψ**, is what precoding fights
    - ZF's power penalty **1/(1 − ρ²)**; MRT's interference ceiling **1/ρ²**
    - Where the curves cross, and why **RZF tracks the better of the two**

    **Assumes:** [Precoding in a 2×2 Toy: Reading the Effective Channel](precoding-toy.md).

---

## 1. One number decides it

Give both users the same channel strength and let their channel vectors make an angle ψ. Everything then depends on the
**correlation** $\rho = \cos\psi$:

- **ZF** must keep each beam orthogonal to the *other* user. The part of $\mathbf h_k$ that is orthogonal to the other channel
  has squared length $1-\rho^2 = \sin^2\psi$, so ZF delivers only that fraction of the power:

$$
\mathrm{SINR}_{\rm ZF} = \frac{P}{2}\,(1-\rho^2).
$$

- **MRT** points each beam straight at its user and keeps the full gain, but the other user hears it with power fraction ρ²:

$$
\mathrm{SINR}_{\rm MRT} = \frac{P/2}{\rho^2 P/2 + 1}\;\xrightarrow{P\to\infty}\;\frac{1}{\rho^2}.
$$

ZF is a **power** problem; MRT is an **interference** problem. At 45° (ρ² = 0.5) ZF loses 3 dB and MRT can never get above
3 dB SINR, however much power it spends.

<div class="nf-demo" data-demo="c-nulls"></div>

Things to try (10 dB):

- **ψ = 45°.** MRT 2.56, ZF 3.61, RZF 3.94 b/s/Hz, against 5.17 with no interference at all.
- **ψ = 20°.** The users are nearly aligned. ZF pays 9.3 dB and drops to 1.33; MRT, interference limited, gets 1.89; RZF 2.43.
- **ψ = 90°.** All three reach the bound: orthogonal users cost nothing.
- **Right panel, ψ = 30°.** MRT flattens out (interference ceiling) while ZF keeps climbing at full slope. RZF hugs MRT at low SNR
  and ZF at high SNR.

## 2. Why this matters for massive MIMO

With M antennas and i.i.d. channels, $\rho^2 \approx 1/M$: users become nearly orthogonal (**favourable propagation**), the ZF
penalty $1/(1-\rho^2)$ tends to one and MRT's ceiling $1/\rho^2 \approx M$ moves out of reach. In the near field, two users at the
same angle but different distances can also have small ρ, which is why distance can serve as a multiplexing dimension
([LDMA](range-multiplexing.md)).

??? note "The maths: the general ZF penalty"
    With unit-norm channels, $\mathbf H^T\mathbf H = \begin{bmatrix}1&\rho\\ \rho&1\end{bmatrix}$ and
    $\mathrm{tr}\big((\mathbf H^T\mathbf H)^{-1}\big) = 2/(1-\rho^2)$. Normalising $\mathbf W = \mathbf H(\mathbf H^T\mathbf H)^{-1}$
    gives $\mathbf E = \mathbf I\sqrt{(1-\rho^2)/2}$, hence the SINR above. For K users, ZF user k gets
    $P_k / [(\mathbf H^H\mathbf H)^{-1}]_{kk}$, and $1/[(\mathbf H^H\mathbf H)^{-1}]_{kk}$ is the squared distance from $\mathbf h_k$
    to the subspace spanned by the other users' channels.

**Related:** [One Beam, Two Jobs: Pointing at Users, Illuminating Targets](../isac/isac-beamforming.md)

## Further reading

- C. B. Peel, B. M. Hochwald and A. L. Swindlehurst, "A vector-perturbation technique for near-capacity multiantenna multiuser communication, Part I: channel inversion and regularization," *IEEE Trans. Commun.*, vol. 53, no. 1, 2005.
- E. Björnson, M. Bengtsson and B. Ottersten, "Optimal multiuser transmit beamforming: a difficult problem with a simple solution structure," *IEEE Signal Process. Mag.*, vol. 31, no. 4, 2014.
- T. Yoo and A. Goldsmith, "On the optimality of multiantenna broadcast scheduling using zero-forcing beamforming," *IEEE J. Sel. Areas Commun.*, vol. 24, no. 3, 2006.

---

:octicons-arrow-left-24: [Precoding in a 2×2 Toy: Reading the Effective Channel](precoding-toy.md) &nbsp;·&nbsp; [Precoding Metrics: Sum Rate, Fairness and Energy Efficiency](precoding-metrics.md) :octicons-arrow-right-24:
