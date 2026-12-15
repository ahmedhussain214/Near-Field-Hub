---
title: "MIMO: The SVD and Water-Filling"
description: "How a MIMO channel splits into parallel spatial streams with the SVD, and how the transmitter should share its power among them: water-filling."
---

# MIMO: The SVD and Water-Filling

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **SVD**: precode with V, combine with Uᴴ, get parallel channels
    - Why the eigenvalues of HᴴH are the **stream gains**
    - **Water-filling**: the optimal power split, and when it matters
    - Equal power, and what to do without channel knowledge

    **Assumes:** [MIMO Channel Models](mimo-channel-models.md), [Channel Capacity: AWGN, Fading and Bandwidth](channel-capacity.md).

---

## 1. Untangling the matrix

In $\mathbf y = \mathbf H\mathbf x + \mathbf n$ every receive antenna hears every transmit antenna. The singular value
decomposition writes any matrix as rotate, scale, rotate:

$$
\mathbf H = \mathbf U\,\boldsymbol\Sigma\,\mathbf V^H .
$$

If the transmitter knows $\mathbf H$, it sends $\mathbf x = \mathbf V\tilde{\mathbf x}$, and the receiver computes
$\tilde{\mathbf y} = \mathbf U^H\mathbf y$. Since $\mathbf U$ and $\mathbf V$ are unitary,

$$
\tilde y_i = \sigma_i\,\tilde x_i + \tilde n_i ,
$$

a set of independent scalar channels with power gains $\lambda_i = \sigma_i^2$, the eigenvalues of $\mathbf H^H\mathbf H$ from
[MIMO Channel Models](mimo-channel-models.md). Each carries its own stream.

## 2. Sharing the power: water-filling

With total power $P$, how much should each stream get? Stream $i$ has a noise-to-gain ratio $1/\lambda_i$, its "floor". The
capacity-optimal answer pours power like water over the floors, up to a common level $\mu$:

$$
p_i = \left(\mu - \frac{1}{\lambda_i}\right)^{+},\qquad \sum_i p_i = P .
$$

Strong streams get more power; streams whose floor is above the water get none.

<div class="nf-demo" data-demo="c-wf"></div>

Things to try (4 × 4, ρ = 0.5):

- **5 dB**: three of four streams are on. Water-filling gives 7.66 bit/s/Hz against 6.71 with equal power.
- **−10 dB**: only the strongest stream is on (all power in one beam), and water-filling **doubles** the rate: 1.20 against
  0.60 bit/s/Hz. At low SNR, beamforming is the right strategy.
- **30 dB**: the water is deep, every stream gets almost the same power, and both give 34.1 bit/s/Hz. At high SNR, equal power
  is nearly optimal, and the transmitter does not need to know the channel.
- **Correlation 0.9**: the weakest eigenvalue sinks, one stream switches off even at 30 dB, and capacity drops to about 24.

## 3. With and without channel knowledge

| Transmitter knows H? | Strategy | Capacity |
|---|---|---|
| Yes | SVD precoding + water-filling | $\sum_i \log_2(1 + p_i\lambda_i)$ |
| No (only the receiver knows) | equal power on each antenna; receiver separates the streams (MMSE-SIC) | $\log_2\det(\mathbf I + \frac{P}{N_t}\mathbf H^H\mathbf H)$ |

In one user's link the SVD is the whole story. With many users, each with a few antennas, the transmitter can no longer
diagonalise everyone at once, and precoding becomes the subject of [massive MIMO](linear-precoders.md) (Part 4).

??? note "The maths: deriving water-filling"
    Maximise $\sum_i\log_2(1 + p_i\lambda_i)$ subject to $\sum_i p_i = P$, $p_i \ge 0$. The Lagrangian condition is

    $$
    \frac{\lambda_i}{1 + p_i\lambda_i} = \nu \quad\Longrightarrow\quad p_i = \frac{1}{\nu} - \frac{1}{\lambda_i},
    $$

    clipped at zero (KKT). With $\mu = 1/\nu$ this is the water level. In practice, sort $\lambda_1 \ge \lambda_2 \ge \dots$, try
    using the $m$ strongest streams, set $\mu = (P + \sum_{i\le m}1/\lambda_i)/m$, and decrease $m$ until $\mu > 1/\lambda_m$.

## Further reading

- I. E. Telatar, "Capacity of multi-antenna Gaussian channels," *Eur. Trans. Telecommun.*, vol. 10, no. 6, 1999.
- T. M. Cover and J. A. Thomas, *Elements of Information Theory*, 2nd ed., Wiley, 2006, ch. 9.
- R. W. Heath Jr. and A. Lozano, *Foundations of MIMO Communication*, Cambridge University Press, 2018.

---

:octicons-arrow-left-24: [Channel Capacity: AWGN, Fading and Bandwidth](channel-capacity.md) &nbsp;·&nbsp; [Multiple Access: OFDMA, SDMA and NOMA](multiple-access.md) :octicons-arrow-right-24:
