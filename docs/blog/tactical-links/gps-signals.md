---
title: "GPS Signals: Spread Spectrum Below the Noise"
description: "GPS satellites transmit direct-sequence signals that arrive about 20 dB below the receiver's noise. The C/A code, acquisition as a delay-Doppler search, and why modern signals use BOC and faster chips."
---

# GPS Signals: Spread Spectrum Below the Noise

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - The legacy **L1 C/A** signal: 1023-chip Gold code at 1.023 Mchip/s, 50 b/s data
    - **Acquisition**: a two-dimensional search over code phase and Doppler
    - Coherent and non-coherent integration, and **straddle loss**
    - Modern signals: **L2C, L5, L1C (BOC/MBOC)**, M-code, and what spreading the spectrum outward buys

    **Assumes:** [Direct Sequence: Chips, PN Codes and the Correlator](dsss.md).

---

## 1. The C/A signal

Every GPS satellite transmits, on L1 = 1575.42 MHz, a BPSK signal spread by its own **C/A code**: a 1023-chip Gold code at
1.023 Mchip/s, repeating every millisecond. On top sits the 50 b/s navigation message, so each bit spans 20 code periods:
20 460 chips per bit, about 43 dB of processing gain. The specified minimum received power is −158.5 dBW, which in a 2 MHz band is
roughly 17 to 20 dB **below** the receiver's thermal noise (depending on its noise figure). A GPS receiver never "sees" the signal; it finds it only by correlation.

| Signal | Carrier | Chip rate | Modulation | Notes |
|---|---|---|---|---|
| L1 C/A | 1575.42 MHz | 1.023 Mchip/s | BPSK-R(1) | legacy civil signal, 1023-chip Gold codes |
| P(Y) | L1, L2 (1227.60 MHz) | 10.23 Mchip/s | BPSK-R(10) | military, encrypted |
| L2C | 1227.60 MHz | 1.023 Mchip/s (two codes time-multiplexed) | BPSK | second civil signal |
| L5 | 1176.45 MHz | 10.23 Mchip/s | BPSK-R(10), data + pilot | aviation safety-of-life band |
| L1C | 1575.42 MHz | 1.023 Mchip/s | MBOC (≈ BOC(1,1)), data + pilot | interoperable with Galileo E1 |
| M-code | L1, L2 | 5.115 Mchip/s | BOC(10,5) | military, split spectrum |

## 2. Acquisition: a search in delay and Doppler

The receiver does not know the code phase (1023 possibilities) nor the Doppler shift (up to about ±5 kHz from satellite and
receiver motion, plus oscillator error). For each candidate pair it correlates T milliseconds of signal with a local replica,
optionally adds K such results non-coherently, and looks for a cell that stands out.

<div class="nf-demo" data-demo="t-gps"></div>

Things to try:

- **C/N0 = 35 dB-Hz, T = 1 ms, K = 4.** Each coherent block has only 5 dB of SNR and the search usually locks onto a noise
  peak somewhere among the ~21 000 cells.
- **Same, T = 10 ms.** 15 dB per block and the true cell stands out (peak about 11 dB above the average cell).
- **C/N0 = 30 dB-Hz (indoors, under foliage), T = 10 ms, K = 20.** Still found, but only about 7 dB above the average: weak-signal
  receivers integrate for seconds and use assistance data to shrink the search.
- **T = 5 ms with 500 Hz Doppler bins.** The Doppler response is only 1/T = 200 Hz wide: a signal between bins loses up to 15 dB
  (**straddle loss**) and acquisition fails. Bins must be about 1/(2T) apart, so longer integration means more cells.

Coherent integration is limited by the 20 ms data bits (a sign flip in the middle cancels the sum) and by oscillator stability;
the modern **pilot** channels (L5, L1C, L2C CL code) carry no data precisely so that receivers can integrate longer.

## 3. Spectra: why BOC and faster chips

<div class="nf-demo" data-demo="t-gpsspec"></div>

The precision of code tracking depends on how sharp the correlation peak is, i.e. on the signal's **RMS bandwidth**. With a
24 MHz front end the C/A signal has an RMS bandwidth of 1.13 MHz, L1C 2.53 MHz, L5 and P(Y) 3.48 MHz, and the M-code 9.06 MHz.
**BOC** (binary offset carrier) multiplies the code by a square-wave subcarrier, moving power away from the centre: sharper
peaks, better multipath rejection, and spectral separation from the legacy C/A signal on the same carrier. Shrink the front
end to 4 MHz and the M-code keeps only 2 % of its power: wide signals need wide receivers.

??? note "The maths: acquisition statistics and BOC spectra"
    A coherent correlation over $T$ gives SNR $\approx (C/N_0)\,T$; at the right cell the output is
    $\sqrt{(C/N_0)T}\,R(\tau)\,\mathrm{sinc}(\Delta f\,T)e^{j\phi}$ plus unit complex noise, and $K$ non-coherent sums give a
    non-central chi-square statistic with $2K$ degrees of freedom. The Doppler loss at offset $\Delta f$ is $\mathrm{sinc}^2(\Delta f T)$,
    so with bin spacing $\delta f$ the worst case is $\mathrm{sinc}^2(\delta f T/2)$; $\delta f = 1/(2T)$ keeps it below 0.9 dB.
    The power spectral density of BPSK-R($n$) is $f_c^{-1}\mathrm{sinc}^2(f/f_c)$ with $f_c = n \times 1.023$ MHz; for sine-phased
    BOC($m,n$) with $k = 2f_s/f_c$ even,
    $$G(f) = f_c\left[\frac{\sin(\pi f/f_c)\tan(\pi f/2f_s)}{\pi f}\right]^2,\qquad f_s = m\times1.023\ \text{MHz}.$$

## Further reading

- E. D. Kaplan and C. J. Hegarty (eds.), *Understanding GPS/GNSS: Principles and Applications*, 3rd ed., Artech House, 2017.
- P. Misra and P. Enge, *Global Positioning System: Signals, Measurements, and Performance*, 2nd ed., Ganga-Jamuna Press, 2006.
- IS-GPS-200, *Navstar GPS Space Segment / Navigation User Interfaces*; IS-GPS-705 (L5) and IS-GPS-800 (L1C), GPS.gov.
- J. W. Betz, "Binary offset carrier modulations for radionavigation," *Navigation*, vol. 48, no. 4, 2001.

---

:octicons-arrow-left-24: [Frequency Hopping: Moving Away from the Jammer](fhss.md) &nbsp;·&nbsp; [A Field Guide to NATO and Tactical Waveforms](nato-waveforms.md) :octicons-arrow-right-24:
