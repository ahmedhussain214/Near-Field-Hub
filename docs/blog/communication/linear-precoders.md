---
title: "Linear Precoding: MRT, ZF and RZF"
description: "The three standard downlink precoders compared on rate, interference and complexity, with an interference map you can inspect."
---

# Linear Precoding: MRT, ZF and RZF

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **MRT**: maximise each user's own signal
    - **ZF**: null all inter-user interference
    - **RZF (regularised ZF, MMSE-type)**: the balance between the two
    - How their sum rates scale with SNR, M and K

    **Assumes:** [From Bits to Antennas: The Multi-User MIMO Signal Flow](mu-mimo-signal-flow.md), [Favorable Propagation](favorable-propagation.md).

---

## 1. Three answers to one question

Each column $\mathbf w_k$ of the precoder decides how user k's symbol is spread over the antennas. Three classic choices:

| Precoder | Formula ($\mathbf W$ up to power normalisation) | Idea | Best at |
|---|---|---|---|
| **MRT** (maximum-ratio) | $\mathbf H$ | point each beam at its user; ignore the others | low SNR, M ≫ K |
| **ZF** (zero-forcing) | $\mathbf H(\mathbf H^H\mathbf H)^{-1}$ | each beam has nulls at all other users | high SNR |
| **RZF** (regularised ZF) | $\mathbf H(\mathbf H^H\mathbf H + \frac{K}{P}\mathbf I)^{-1}$ | trade a little interference for more signal | everywhere |

RZF becomes MRT at low SNR (the regularisation dominates) and ZF at high SNR.

<div class="nf-demo" data-demo="c-precode"></div>

Things to try (32 antennas, 8 users, 10 dB):

- **Sum rates**: MRT 19.0, ZF 39.9, RZF 40.0 bit/s/Hz. MRT's curve flattens at high SNR: more power raises the interference just
  as much as the signal.
- **Interference map**: with ZF only the diagonal is lit. Switch to MRT and the off-diagonal entries appear.
- **128 antennas**: MRT 34.1 against 57.8 for ZF and RZF. [Favorable propagation](favorable-propagation.md) keeps MRT's
  interference small but not zero: its SINR saturates near M/(K−1) = 18 (12.6 dB), while ZF keeps growing with power. Lower the
  SNR to −10 dB and the three curves meet.
- **Line of sight with random directions**: MRT 29.1, ZF 31.2, RZF 35.4. When two users happen to be close in angle, ZF
  spends a lot of power nulling one at the other; RZF does not.
- **16 users on 16 antennas** (M = K) at −5 dB: ZF collapses to 0.24 bit/s/Hz because $\mathbf H^H\mathbf H$ is badly
  conditioned, while MRT gets 5.1 and RZF 5.3.

## 2. Complexity

MRT needs no matrix inversion: just the channel estimates. ZF and RZF need a K × K inverse per subcarrier and coherence block,
which is affordable for tens of users, and they are what deployed massive-MIMO base stations use.

??? note "The maths: SINR of ZF and asymptotic rates"
    With $\mathbf W = \mathbf H(\mathbf H^H\mathbf H)^{-1}/\sqrt{\mathrm{tr}((\mathbf H^H\mathbf H)^{-1})}$, the interference is zero and every user gets

    $$
    \mathrm{SINR}^{\mathrm{ZF}} = \frac{P}{\mathrm{tr}\big((\mathbf H^H\mathbf H)^{-1}\big)}
    \approx \frac{P\,(M-K)}{K}\quad\text{(i.i.d. Rayleigh, large M)}.
    $$

    For MRT with equal power, $\mathrm{SINR}^{\mathrm{MRT}} \approx \frac{P M/K}{P(K-1)/K + 1}$, which saturates at
    $M/(K-1)$ as $P \to \infty$: the flat MRT curve in the demo. RZF with regularisation $K/P$ maximises a signal-to-leakage-and-noise
    ratio and is optimal among linear precoders for symmetric users.

## Further reading

- C. B. Peel, B. M. Hochwald and A. L. Swindlehurst, "A vector-perturbation technique for near-capacity multiantenna multiuser communication—Part I: channel inversion and regularization," *IEEE Trans. Commun.*, vol. 53, no. 1, 2005.
- M. Joham, W. Utschick and J. A. Nossek, "Linear transmit processing in MIMO communications systems," *IEEE Trans. Signal Process.*, vol. 53, no. 8, 2005.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.

---

:octicons-arrow-left-24: [Favorable Propagation](favorable-propagation.md) &nbsp;·&nbsp; [Uplink Combining: MR, ZF and MMSE](uplink-combining.md) :octicons-arrow-right-24:
