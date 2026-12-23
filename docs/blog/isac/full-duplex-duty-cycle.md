---
title: "Duty Cycle and Full Duplex: Listening While Transmitting"
description: "Pulsed radars listen between pulses, comm transceivers never listen on their own band, a monostatic ISAC node must do both at once. The self-interference ladder, ADC dynamic range and the blind zone."
---

# Duty Cycle and Full Duplex: Listening While Transmitting

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - Radar duty cycles versus **continuous** communication
    - The monostatic problem: an echo **60–100 dB below** the node's own leakage
    - Isolation, cancellation and **ADC dynamic range**
    - The pulsed alternative and its **blind range cτ/2**

    **Assumes:** [Monostatic, Bistatic and Networked ISAC](isac-architectures.md).

---

## 1. Three ways to share time with yourself

- A **pulsed radar** transmits briefly, then switches its receiver on: it never hears itself, but cannot see targets closer
  than $c\tau/2$ (τ the pulse length).
- An **FMCW radar** transmits and receives continuously, relying on antenna isolation and on the fact that its own leakage
  appears at zero beat frequency.
- A **communication transceiver** never listens on the band it transmits in: TDD separates in time, FDD in frequency.

A monostatic ISAC node transmits a continuous OFDM downlink **and** must listen to its echo at the same time on the same band.
It is a full-duplex radio.

<div class="nf-demo" data-demo="i-si"></div>

Things to try (28 GHz, 400 MHz, 30 dBm, 20 dBi antennas, target 50 m, 0 dBsm):

- **Isolation 40 dB, 10-bit ADC.** The leakage arrives at −10 dBm, the echo at −70 dBm, 60 dB weaker. The ADC is scaled to the
  leakage, so its quantisation floor (62 dB down) sits above thermal noise: **self-interference limits the radar**.
- **Raise isolation to 50 dB** or use a 12-bit ADC: the node becomes noise-limited. Practical full-duplex ISAC prototypes reach
  over 100 dB with separate antennas, RF cancellation and digital cancellation.
- **Pulsed alternative, 1 µs pulses.** The blind range is 150 m, so the target at 50 m is invisible; 0.1 µs pulses shrink it to
  15 m but carry little energy each.

## 2. Why this is an ISAC-specific problem

Communication solved self-interference by never needing to hear itself. Radar solved it by pulsing or by modest FMCW
isolation at short range. ISAC needs continuous transmission (for throughput) and simultaneous reception (for monostatic
sensing), so it either invests in full-duplex hardware or moves the receiver elsewhere: the [bistatic and networked
architectures](isac-architectures.md).

??? note "The maths: the self-interference ladder"
    With isolation $L_{\rm iso}$, the leakage power at the receiver is $P_t - L_{\rm iso}$ (dBm). The echo is
    $P_t + 2G + 20\log\lambda + \sigma - 30\log 4\pi - 40\log R$. An ADC with b bits scaled to its largest input has an SQNR of
    $6.02b + 1.76$ dB, so its floor is $P_t - L_{\rm iso} - 6.02b - 1.76$. The radar is noise-limited when this floor is below
    $kTBF$:

    $$
    L_{\rm iso} \ge P_t - kTBF - (6.02b + 1.76).
    $$

**Related:** [FMCW Radar](../sensing/fmcw-radar.md) · [Pulses, PRF and Ambiguity](../sensing/radar-waveforms-prf.md)

## Further reading

- C. Baquero Barneto, T. Riihonen, M. Turunen, L. Anttila, M. Fleischer, K. Stadius, J. Ryynänen and M. Valkama, "Full-duplex OFDM radar with LTE and 5G NR waveforms: challenges, solutions, and measurements," *IEEE Trans. Microw. Theory Techn.*, vol. 67, no. 10, 2019.
- J. A. Zhang et al., "An overview of signal processing techniques for joint communication and radar sensing," *IEEE J. Sel. Topics Signal Process.*, vol. 15, no. 6, 2021.
- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.

---

:octicons-arrow-left-24: [One Beam, Two Jobs: Pointing at Users, Illuminating Targets](isac-beamforming.md) &nbsp;·&nbsp; [How Each Helps the Other: Sensing-Assisted Communication and Beyond](sensing-assisted-communication.md) :octicons-arrow-right-24:
