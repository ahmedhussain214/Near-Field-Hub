---
title: "Channel Estimation and Equalization"
description: "How the receiver measures the channel with pilots and undoes it: least-squares and MMSE estimates, pilot spacing versus Doppler, and one-tap equalization. Interactive demo."
---

# Channel Estimation and Equalization

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The channel **scales and rotates** every symbol: $y = hx + n$
    - **Least-squares** estimation from pilots, and the noise it leaves
    - **Pilot placement**: preamble versus pilots spread in time
    - **Equalization**: dividing by the estimate

    **Assumes:** [Synchronization: Timing, Frequency and Phase](synchronization.md).

---

## 1. Measure, then undo

A narrowband wireless channel multiplies each symbol by a complex gain $h$: it attenuates and rotates the constellation, and
$h$ changes as the user moves. The receiver estimates $h$ from **pilots** (known symbols): dividing the received pilot by the
sent pilot gives a noisy sample of $h$, and averaging $N_p$ pilots divides the noise by $N_p$. The data are then **equalized**
by dividing by the estimate $\hat h$.

Two trade-offs follow. More pilots mean a better estimate but fewer data symbols. And the channel must not change much between
pilots, so pilots must be spaced closer when the user moves faster.

<div class="nf-demo" data-demo="c-chest"></div>

Things to try:

- **Default (8 pilots spread through the block).** The received points form a rotated, scaled ring; after dividing by the interpolated estimate they return to the four QPSK points, with no bit errors.
- **Preamble, with Doppler.** All pilots at the start give one estimate; as the channel phase drifts by 86° over the block, the late symbols rotate off their points: 59 bit errors. Set the Doppler to 0 and the preamble works perfectly.
- **2 pilots, spread.** Each pilot estimate is noisy and the interpolation inherits that noise; raise to 20 pilots and the estimate tightens.
- **Raise the Doppler** to 0.01: the phase turns 430° over the block, and pilots must be close enough to follow it.

## 2. Estimators and equalizers

| | Least squares (LS) | MMSE |
|---|---|---|
| Estimate | $\hat h = \frac1{N_p}\sum_p y_p x_p^*/|x_p|^2$ | $\hat h = \frac{\sigma_h^2}{\sigma_h^2 + N_0/N_p}\,\hat h_{\text{LS}}$ |
| Needs | nothing | channel and noise statistics |
| Error | $N_0/N_p$ | $\frac{\sigma_h^2 N_0/N_p}{\sigma_h^2 + N_0/N_p}$ (smaller) |

For a single-tap channel, equalizing is a division, and zero-forcing and MMSE equalizers make the same decisions for PSK. With
**multipath**, the channel smears symbols into each other (ISI) and needs either a multi-tap equalizer or OFDM, which turns it
back into one tap per subcarrier (Part 3).

In 5G the pilots are **demodulation reference signals** (DMRS), placed in time and frequency according to the expected delay
spread and Doppler.

??? note "The maths: LS and MMSE estimates"
    With pilots $x_p$, $|x_p| = 1$, and $y_p = h x_p + n_p$, $n_p\sim\mathcal{CN}(0, N_0)$:

    $$
    \hat h_{\text{LS}} = \frac1{N_p}\sum_{p=1}^{N_p} y_p x_p^*,\qquad \mathbb E|\hat h_{\text{LS}} - h|^2 = \frac{N_0}{N_p}.
    $$

    If $h\sim\mathcal{CN}(0, \sigma_h^2)$, the MMSE estimate shrinks the LS estimate toward zero by
    $\sigma_h^2/(\sigma_h^2 + N_0/N_p)$. With a time-varying channel $h_k = h_0 e^{j2\pi f_D kT}$, a preamble estimate taken at
    $k = 0$ is off by a phase $2\pi f_D kT$ at symbol $k$; pilots spaced $\Delta$ symbols apart track it if
    $f_D T\,\Delta \ll 1$ (the [coherence time](doppler-coherence-time.md) must exceed the pilot spacing).

## Further reading

- S. M. Kay, *Fundamentals of Statistical Signal Processing: Estimation Theory*, Prentice Hall, 1993, ch. 4 and 12.
- M. K. Ozdemir and H. Arslan, "Channel estimation for wireless OFDM systems," *IEEE Commun. Surveys Tuts.*, vol. 9, no. 2, 2007.
- 3GPP TS 38.211, *NR; Physical channels and modulation*, sec. 7.4.1.1 (DMRS).

---

:octicons-arrow-left-24: [Synchronization: Timing, Frequency and Phase](synchronization.md) &nbsp;·&nbsp; [Path Loss and the Link Budget](path-loss-link-budget.md) :octicons-arrow-right-24:
