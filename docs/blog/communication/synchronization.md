---
title: "Synchronization: Timing, Frequency and Phase"
description: "What a receiver must learn before it can detect anything: the symbol timing, the carrier frequency offset and the carrier phase, and how pilots let it estimate and remove them. Interactive demo."
---

# Synchronization: Timing, Frequency and Phase

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Timing**: sample at the centre of the eye
    - **Carrier frequency offset**: the constellation spins
    - **Phase offset**: the constellation is rotated
    - Estimating them from **pilots**

    **Assumes:** [Detection and Bit Error Rate](detection-and-ber.md).

---

## 1. Three unknowns

The receiver's clock and oscillator are not the transmitter's. Before detection it must estimate:

- **Symbol timing.** Sampling off the eye's centre adds ISI and shrinks the noise margin.
- **Carrier frequency offset (CFO).** Oscillators differ by a few parts per million: at 3.5 GHz, 10 ppm is 35 kHz. The offset makes the received phase grow linearly in time, so the constellation **spins**.
- **Carrier phase.** Even with the right frequency, an unknown phase rotates every point.

Known **pilot** symbols, inserted at agreed positions, let the receiver measure the phase at those positions, fit a line through
them (offset = intercept, CFO = slope), and undo it on the data symbols.

<div class="nf-demo" data-demo="c-sync"></div>

Things to try:

- **No correction.** With a CFO of 0.4% of the symbol rate the phase turns by 1.4° per symbol, 290° over the block: the points smear into a ring and 214 bits are wrong.
- **Phase from pilots.** One average phase cannot follow a phase that keeps growing: still 148 errors.
- **Phase + frequency.** Fitting a line through the pilot phases recovers the 0.40% offset: no errors, but the clusters are wide because the timing is still 0.25 T off (error vector magnitude −8 dB).
- **Timing + phase + frequency.** The receiver picks the sampling instant with the largest output energy (0.22 T here); the clusters tighten to −17 dB.

## 2. In real systems

| Parameter | Typical method | Example |
|---|---|---|
| Frame and timing | correlate with a known preamble | Wi-Fi short and long training fields |
| Coarse CFO | phase between repeated preamble halves | Schmidl–Cox in OFDM |
| Fine CFO and phase | pilots or decision-directed loops | 5G phase-tracking reference signals |
| Clock tracking | timing error detector (Gardner, Mueller–Müller) | single-carrier modems |

In [OFDM](index.md) (Part 3), a residual CFO also breaks the orthogonality of the subcarriers and causes inter-carrier
interference.

??? note "The maths: CFO and phase from pilots"
    With timing right, the sample is $y_k = s_k\,e^{j(2\pi\Delta f kT + \phi)} + n_k$. At pilot positions
    $k \in \mathcal P$, $\theta_k = \arg(y_k s_k^*) \approx \phi + 2\pi\Delta f T\,k$ (after unwrapping). A least-squares line fit
    gives

    $$
    \widehat{2\pi\Delta fT} = \frac{\sum_k (k - \bar k)(\theta_k - \bar\theta)}{\sum_k (k - \bar k)^2},\qquad
    \hat\phi = \bar\theta - \widehat{2\pi\Delta fT}\,\bar k,
    $$

    and the data are corrected by $e^{-j(\hat\phi + \widehat{2\pi\Delta fT}\,k)}$. Timing is chosen as
    $\hat\tau = \arg\max_\tau \sum_k |r(kT + \tau)|^2$, which peaks at the eye's centre for a raised-cosine pulse.

## Further reading

- T. M. Schmidl and D. C. Cox, "Robust frequency and timing synchronization for OFDM," *IEEE Trans. Commun.*, vol. 45, no. 12, 1997.
- F. M. Gardner, "A BPSK/QPSK timing-error detector for sampled receivers," *IEEE Trans. Commun.*, vol. 34, no. 5, 1986.
- U. Mengali and A. N. D'Andrea, *Synchronization Techniques for Digital Receivers*, Plenum, 1997.

---

:octicons-arrow-left-24: [Detection and Bit Error Rate](detection-and-ber.md) &nbsp;·&nbsp; [Channel Estimation and Equalization](channel-estimation-equalization.md) :octicons-arrow-right-24:
