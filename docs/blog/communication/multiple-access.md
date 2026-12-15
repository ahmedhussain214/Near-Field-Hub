---
title: "Multiple Access: OFDMA, SDMA and NOMA"
description: "How many users share one channel: orthogonal splits in time and frequency, OFDMA scheduling and multi-user diversity, spatial division with arrays, and power-domain NOMA with SIC."
---

# Multiple Access: OFDMA, SDMA and NOMA

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Orthogonal** access: TDMA, FDMA and OFDMA
    - **Multi-user diversity**: give each resource block to the user whose channel is best there
    - **SDMA**: separating users by direction with an array
    - **NOMA**: superposing users in power and cancelling interference (SIC)

    **Assumes:** [OFDM: Many Slow Carriers Instead of One Fast One](ofdm.md), [Channel Capacity: AWGN, Fading and Bandwidth](channel-capacity.md).

---

## 1. Sharing without interfering

The simplest way to serve many users is to give each its own slice of the resources so that nobody interferes:

| Scheme | Users separated by | Example |
|---|---|---|
| FDMA | frequency band | 1G analogue cellular |
| TDMA | time slot | GSM |
| CDMA | spreading code | 3G |
| **OFDMA** | groups of subcarriers *and* time slots (resource blocks) | 4G, 5G, Wi-Fi 6 |
| **SDMA** | direction (beams of an antenna array) | multi-user MIMO, massive MIMO |
| **NOMA** | power level, on the same resource | proposed for 5G and beyond |

## 2. OFDMA and multi-user diversity

In OFDMA the time–frequency grid is cut into **resource blocks**. Because each user's channel fades differently over frequency
and time ([the four regimes](fading-regimes.md)), a block that is in a fade for one user is often strong for another. A
scheduler that gives each block to the user with the best channel there turns fading into a gain.

## 3. NOMA: sharing the same block

NOMA lets two users share the *same* block. The base station superposes a weak signal for the near user (strong channel) on a
strong signal for the far user (weak channel):

- the **far user** decodes its own signal, treating the near user's signal as noise;
- the **near user** first decodes the far user's signal (it can, since its channel is better), subtracts it (**successive
  interference cancellation**, SIC), then decodes its own.

<div class="nf-demo" data-demo="c-ma"></div>

Things to try:

- **OFDMA, best channel per block**: 5.23 bit/s/Hz per block on average, against 4.09 with a fixed split: a **28 %** multi-user
  diversity gain. Switch to *fixed blocks* and watch the dim (faded) blocks appear.
- **NOMA, far user 12 dB weaker, α = 0.2**: the near user gets 2.87 bit/s/Hz and the far user 1.10. Time sharing at the same
  near-user rate leaves the far user only 0.68.
- **Set the gap to 0 dB**: the curve and the line meet. NOMA helps only when users have very different channels.

Best-channel scheduling is unfair: a user who is always weak never gets served. Real schedulers use **proportional fair**
scheduling: each block goes to the user whose current rate is highest *relative to its own average*.

## 4. SDMA: users separated in space

An array with many antennas can point a separate beam at each user, all on the same time–frequency block. This is spatial
division multiple access, and in its large-array form it is **massive MIMO**: the subject of Part 4, starting from how bits for
several users are mapped onto the antennas.

??? note "The maths: the two-user NOMA rates"
    With total power $P$ (noise 1), channel gains $g_1 > g_2$ and a fraction $\alpha$ of the power for the near user, the
    transmitted signal is $x = \sqrt{\alpha P}\,s_1 + \sqrt{(1-\alpha)P}\,s_2$. With SIC at the near user,

    $$
    R_1 = \log_2(1 + \alpha P g_1),\qquad R_2 = \log_2\!\left(1 + \frac{(1-\alpha)P g_2}{\alpha P g_2 + 1}\right).
    $$

    Time sharing (OMA) reaches only the straight line between $(\log_2(1+Pg_1), 0)$ and $(0, \log_2(1+Pg_2))$. Superposition with
    SIC achieves the capacity region of this degraded broadcast channel, which lies outside that line when $g_1 \ne g_2$.

    **Multi-user diversity**: with $K$ users in independent Rayleigh fading, the best user's SNR on a block grows like
    $\bar\gamma\ln K$, so the sum rate keeps growing with the number of users.

## Further reading

- R. Knopp and P. A. Humblet, "Information capacity and power control in single-cell multiuser communications," *Proc. IEEE ICC*, 1995.
- P. Viswanath, D. Tse and R. Laroia, "Opportunistic beamforming using dumb antennas," *IEEE Trans. Inf. Theory*, vol. 48, no. 6, 2002.
- Y. Saito et al., "Non-orthogonal multiple access (NOMA) for cellular future radio access," *Proc. IEEE VTC Spring*, 2013.
- D. Tse and P. Viswanath, *Fundamentals of Wireless Communication*, Cambridge University Press, 2005, ch. 6.

---

:octicons-arrow-left-24: [MIMO: The SVD and Water-Filling](mimo-svd-waterfilling.md) &nbsp;·&nbsp; [TDD, Reciprocity and the Coherence Block](tdd-reciprocity.md) :octicons-arrow-right-24:
