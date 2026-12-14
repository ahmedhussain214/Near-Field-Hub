---
title: "OFDM Radar"
description: "Using a communication waveform for radar: OFDM subcarriers, dividing out the data, range and velocity from a 2D FFT, the cyclic-prefix range limit, and why it is central to joint sensing and communication. Interactive 77 GHz demo."
---

# OFDM Radar

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - An **OFDM** frame: many subcarriers, each carrying a data symbol
    - Radar processing by **dividing out the data**, then a 2D FFT
    - Resolution, maximum range and the **cyclic prefix** limit
    - Why OFDM radar matters for **joint sensing and communication**

    **Assumes:** [FMCW Radar](fmcw-radar.md), [The Ambiguity Function](ambiguity-function.md).

---

## 1. A data frame is also a radar pulse

Wi-Fi, 4G and 5G all transmit **OFDM**: $N_c$ subcarriers spaced $\Delta f$ apart, each carrying one data symbol $X[k,m]$
(QPSK, 16-QAM, …) per OFDM symbol $m$. Each symbol is preceded by a **cyclic prefix** (CP), a copy of its end, which makes
the channel look like a simple multiplication on every subcarrier.

An echo from a target at range $R$ with radial velocity $v$ multiplies subcarrier $k$ of symbol $m$ by
$e^{-j2\pi k\Delta f\, 2R/c}\, e^{j2\pi f_D m T_s}$. The receiver knows the data it sent, so it can **divide it out**,
leaving a matrix of pure phase ramps:

- an inverse FFT across **subcarriers** gives **range** (resolution $c/2N_c\Delta f$);
- an FFT across **symbols** gives **velocity** (resolution $\lambda/2MT_s$).

<div class="nf-demo" data-demo="ofdm"></div>

Things to try:

- **Correlate instead of divide.** With 16-QAM the background rises from about −59 dB to −47 dB: the random amplitudes of the data stay in the result and spread every target into a noise-like floor. The −50 dB target that was visible is buried. With QPSK (constant amplitude) the two methods are the same.
- **Move the third target beyond 150 m** and set it to 0 dB. Its delay is now longer than the cyclic prefix: at 280 m 22% of each receive window holds the previous symbol, the target loses 2.1 dB, and the floor rises from −59 dB to −45 dB.
- **Shorter cyclic prefix (1/8).** Less overhead, but the interference-free range drops to 75 m.

## 2. OFDM radar in practice

| | FMCW | OFDM |
|---|---|---|
| Range from | beat frequency after mixing | IFFT over subcarriers after division |
| ADC rate | low (beat frequencies only) | the full bandwidth |
| Waveform | fixed chirp | can carry data |
| Maximum range | ADC rate and chirp slope | cyclic prefix ($cT_\text{CP}/2$) without interference |
| Main impairments | phase noise, nonlinearity | Doppler between subcarriers, peak-to-average power |

- **Doppler between subcarriers.** Motion shifts every subcarrier by $f_D$; if $f_D$ is not small compared with $\Delta f$
  (typically below a tenth), subcarriers leak into each other and the floor rises. Fast targets need wider subcarrier spacing.
- **Joint sensing and communication (ISAC).** The same transmission serves a user and senses the scene. In 6G proposals the
  base station's large array places users and targets in its near field, where the beams and the radar both need
  spherical wavefronts ([Near-Field Communication](../communication/index.md), [Near-Field Radar](near-field-radar.md)).

??? note "The maths: division versus correlation"
    After CP removal and an FFT, subcarrier $k$ of symbol $m$ is

    $$
    Y[k,m] = X[k,m]\sum_i a_i\, e^{-j2\pi k\Delta f\,\tau_i}\, e^{j2\pi f_{D,i} m T_s} + N[k,m],
    $$

    as long as every delay $\tau_i$ is shorter than the CP. Division gives $F = Y/X$, the sum of 2D complex exponentials,
    which the 2D FFT turns into peaks at $(\tau_i, f_{D,i})$. Correlation gives $Y X^* = |X|^2 F$: the random factor $|X|^2$
    spreads each peak's energy into a floor about $\mathrm{var}(|X|^2)/(N_c M)$ below it. For 16-QAM
    $\mathrm{var}(|X|^2) = 0.32$, and for QPSK it is zero. Division instead scales the noise by $1/|X|^2$, a small loss for QAM.

## Further reading

- C. Sturm and W. Wiesbeck, "Waveform design and signal processing aspects for fusion of wireless communications and radar sensing," *Proc. IEEE*, vol. 99, no. 7, 2011.
- M. Braun, *OFDM Radar Algorithms in Mobile Communication Networks*, PhD thesis, Karlsruhe Institute of Technology, 2014.
- F. Liu *et al.*, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.

---

:octicons-arrow-left-24: [Phase-Coded Waveforms](phase-coded-waveforms.md) &nbsp;·&nbsp; [MIMO Radar and the Virtual Array](mimo-radar.md) :octicons-arrow-right-24:
