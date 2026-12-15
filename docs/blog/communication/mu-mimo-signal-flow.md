---
title: "From Bits to Antennas: The Multi-User MIMO Signal Flow"
description: "Exactly how each user's bits become QAM symbols, how the precoder mixes them into one signal per antenna, and how every user ends up hearing only its own symbol."
---

# From Bits to Antennas: The Multi-User MIMO Signal Flow

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **signal flow**: bits → coding → QAM symbol per user → precoder → one signal per antenna
    - Why **every antenna carries a mixture** of all users' symbols
    - What each user receives: its own symbol, interference and noise
    - Where precoding sits in an **OFDM** transmitter: per subcarrier, before the IFFT

    **Assumes:** [Symbol Mapping: From Bits to Constellation Points](symbol-mapping.md), [MIMO: The SVD and Water-Filling](mimo-svd-waterfilling.md), [TDD, Reciprocity and the Coherence Block](tdd-reciprocity.md).

---

## 1. The question

In a single-antenna link, bits become symbols and symbols go to the antenna. With K users and M antennas, it is less obvious:
which antenna sends which user's bits? The answer is **all of them**. Each antenna transmits a weighted mixture of every user's
symbol, and the weights are chosen so that the mixtures add up correctly at each user.

## 2. The chain, step by step

| Step | Per user k | Size |
|---|---|---|
| 1. Bits | the data for user k | many bits |
| 2. Channel coding | e.g. LDPC, rate R ([Channel Coding](channel-coding.md)) | bits / R |
| 3. Symbol mapping | groups of $\log_2 Q$ bits → one QAM symbol $s_k$ ([Symbol Mapping](symbol-mapping.md)) | one complex number |
| 4. Stack the users | $\mathbf s = [s_1, \dots, s_K]^T$ | K × 1 |
| 5. **Precode** | $\mathbf x = \mathbf W\mathbf s$, i.e. $x_m = \sum_k w_{mk}\,s_k$ | M × 1 |
| 6. Per antenna | $x_m$ goes through its own RF chain (DAC, mixer, amplifier) | M signals |

Column k of the precoder, $\mathbf w_k$, is the **beam** of user k: it says with which amplitude and phase user k's symbol is
sent from each antenna. Row m says what antenna m transmits: a little of every user.

<div class="nf-demo" data-demo="c-muflow"></div>

Things to try:

- **Watch one antenna.** Its arrow is a tip-to-tail sum of three coloured pieces, one per user: $x_m = w_{m1}s_1 + w_{m2}s_2 + w_{m3}s_3$.
  Press *Step* to send the next symbols and see every antenna change.
- **Precoder: none** (user k on antenna k only). Each antenna now carries one user, but each user hears all antennas: the SINR is
  only 1.9 dB, and the received points are smeared.
- **MRT**: each user's beam matches its own channel. The wanted signal adds up coherently (6.7 dB average SINR) but the beams still
  leak into the other users.
- **ZF**: the weights also cancel each user's symbol at every other user. Each user sees a clean constellation (21.9 dB at
  20 dB SNR), and some antennas transmit almost nothing at this instant because the users' contributions cancel there.
- **16 antennas, 16-QAM**: three users × 4 bits = 12 bits leave the array in every channel use.

## 3. What each user receives

User k hears every antenna through its channel $\mathbf h_k$:

$$
y_k = \mathbf h_k^H\mathbf x + n_k
    = \underbrace{\mathbf h_k^H\mathbf w_k\,s_k}_{\text{own symbol}}
    + \underbrace{\sum_{j\ne k}\mathbf h_k^H\mathbf w_j\,s_j}_{\text{interference}} + n_k .
$$

Each user then needs only one number, the effective gain $\mathbf h_k^H\mathbf w_k$, to undo the rotation and scaling of its
symbol. With many antennas this gain barely fluctuates ([channel hardening](channel-hardening.md)), so it can be known from
statistics or a single downlink pilot.

## 4. With OFDM

In practice each antenna runs an OFDM transmitter ([OFDM](ofdm.md)). Precoding happens **per subcarrier**, before the IFFT,
because the channel differs from subcarrier to subcarrier:

$$
\mathbf x[n] = \mathbf W[n]\,\mathbf s[n] \quad\text{for every subcarrier } n,
$$

then antenna m takes the m-th entries $x_m[n]$ over all subcarriers, runs its own IFFT, adds the cyclic prefix and transmits.
So the full picture is: **bits → QAM symbols per user and subcarrier → per-subcarrier precoding → per-antenna IFFT → M antennas**.

??? note "The maths: the SINR of user k"
    With total transmit power normalised by $\|\mathbf W\|_F^2 = 1$, total SNR $P$, unit-power symbols and unit-variance noise,

    $$
    \mathrm{SINR}_k = \frac{P\,|\mathbf h_k^H\mathbf w_k|^2}{P\sum_{j\ne k}|\mathbf h_k^H\mathbf w_j|^2 + 1}.
    $$

    **MRT**: $\mathbf W \propto \mathbf H$. **ZF**: $\mathbf W \propto \mathbf H(\mathbf H^H\mathbf H)^{-1}$, so that
    $\mathbf H^H\mathbf W$ is diagonal and the interference terms vanish. The demo computes exactly these quantities with an
    i.i.d. Rayleigh channel.

## Further reading

- T. L. Marzetta, E. G. Larsson, H. Yang and H. Q. Ngo, *Fundamentals of Massive MIMO*, Cambridge University Press, 2016.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.
- Q. H. Spencer, A. L. Swindlehurst and M. Haardt, "Zero-forcing methods for downlink spatial multiplexing in multiuser MIMO channels," *IEEE Trans. Signal Process.*, vol. 52, no. 2, 2004.

---

:octicons-arrow-left-24: [TDD, Reciprocity and the Coherence Block](tdd-reciprocity.md) &nbsp;·&nbsp; [Channel Hardening](channel-hardening.md) :octicons-arrow-right-24:
