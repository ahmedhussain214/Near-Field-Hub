---
title: "Burst Synchronisation Under Doppler"
description: "Airborne links often transmit in short bursts, each of which must be found, timed and frequency-corrected from a short preamble. How an FFT on the preamble estimates the frequency offset, how close it gets to the Cramér–Rao bound, and the trade between preamble length, acquisition range and overhead."
---

# Burst Synchronisation Under Doppler

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - Why airborne receivers synchronise **burst by burst** rather than tracking a continuous signal
    - **Frequency estimation** from a preamble with an FFT, and the **Cramér–Rao bound**
    - The **threshold effect**: when the estimator picks a noise peak
    - Network time, timing and the use of navigation data for **Doppler pre-correction**

    **Assumes:** [Spectra After the Amplifier: Constant Envelope versus Linear Modulation](constant-envelope-spectra.md), [Synchronization](../communication/synchronization.md).

---

## 1. Every burst starts from scratch

A cellular handset locks to a continuously transmitting base station and tracks it. An airborne terminal in a TDMA network such as
Link 16 receives a different transmitter in almost every slot, each with its own Doppler (a different relative velocity), timing
(a different range) and, with hopping, a new frequency per pulse. A burst may last a few milliseconds or less. So the receiver must
**detect** the burst, find its **timing**, estimate its **frequency offset** and often its **phase**, all from a known preamble,
before the data start.

<div class="nf-demo" data-demo="a-sync"></div>

Things to try:

- **Defaults (64-symbol preamble, SNR 5 dB, offset 0.13 × symbol rate, zero-padding × 8).** The periodogram peak lands at
  **0.1289** against a true **0.1300**: an error of about 10⁻³ of the symbol rate, close to the Cramér–Rao bound. One FFT covers
  the whole ±0.5 symbol-rate range: no loop to pull in.
- **256 symbols.** The error falls to about **10⁻⁴**: accuracy improves as L^(3/2), so doubling the preamble improves it 2.8 times.
- **16 symbols.** About **3 × 10⁻³**, and the threshold SNR rises: shorter preambles save overhead but fail sooner.
- **Zero-padding × 1.** The estimate is quantised to the FFT bin (1/64 here): **5 × 10⁻³** error even at high SNR. Padding, or
  interpolating between the bins around the peak, removes this floor.
- **SNR below about −5 dB.** The right-hand curve jumps: the largest bin is sometimes a noise peak and the error becomes as large
  as the search range. This **threshold** is the real limit of burst acquisition.

## 2. Timing and network time

Frequency is only half of it. In a TDMA network the receiver also needs the **slot timing**, which depends on the range to the
transmitter: 300 km is a millisecond. Two strategies:

- **Generous guard times**: Link 16 slots (7.8125 ms) leave a propagation guard for line-of-sight ranges of about 300 nautical
  miles (or more in extended-range modes); the receiver searches for the preamble within that window.
- **Network time**: all terminals keep a common time reference (from GPS or from the network's time reference and round-trip timing
  messages), so a terminal knows when each slot starts to within microseconds and can also compute ranges from arrival times.

## 3. Using navigation data

An aircraft knows its own position and velocity from its navigation system, and data links distribute the positions and
velocities of others. That allows **Doppler pre-correction**: predict the shift from geometry and remove most of it before the
estimator, which only has to find the residue (oscillator error, prediction error). Satcom terminals do the same with the
satellite's ephemeris. This is cheap, robust and distinctly airborne: the platform's own avionics help the radio.

??? note "The maths: periodogram estimator and Cramér–Rao bound"
    After removing the known preamble modulation, $L$ samples $x_n = A e^{j(2\pi \nu n + \phi)} + w_n$ remain, with $\nu$ the
    offset in cycles per symbol. The maximum-likelihood estimate is the peak of $|\sum_n x_n e^{-j2\pi\nu n}|$, approximated by a
    zero-padded FFT. For SNR $\rho = A^2/\sigma^2$ the Cramér–Rao bound is
    $$ \operatorname{var}(\hat\nu) \ge \frac{6}{(2\pi)^2 \rho L (L^2 - 1)}, $$
    so the RMS error falls as $L^{-3/2}$. Below a threshold SNR (roughly where $\rho L$ drops below about 10 to 15 dB), outliers
    dominate and the error departs from the bound. The unambiguous range is $|\nu| < 1/2$ for symbol-rate sampling.

## Further reading

- D. C. Rife and R. R. Boorstyn, "Single-tone parameter estimation from discrete-time observations," *IEEE Trans. Inf. Theory*, vol. 20, no. 5, 1974.
- U. Mengali and A. N. D'Andrea, *Synchronization Techniques for Digital Receivers*, Plenum, 1997.
- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008.
- Northrop Grumman, *Understanding Voice and Data Link Networking*, Northrop Grumman Mission Systems, 2014.

---

:octicons-arrow-left-24: [Spectra After the Amplifier: Constant Envelope versus Linear Modulation](constant-envelope-spectra.md) &nbsp;·&nbsp; [The Aeronautical Channel from the Gate to Cruise](aeronautical-channel.md) :octicons-arrow-right-24:
