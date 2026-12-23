---
title: "Why Airborne Links Favour Non-Coherent Modulation"
description: "Coherent detection is the most efficient in white noise, but it needs a phase reference that a fast, manoeuvring aircraft makes expensive. Differential and non-coherent detection, M-ary orthogonal signalling, and where each is used in real aeronautical links."
---

# Why Airborne Links Favour Non-Coherent Modulation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 9 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - **Coherent, differential and non-coherent** detection, and what each needs from the receiver
    - How **phase error** and **frequency offset** erode the advantage of coherent detection
    - **M-ary orthogonal** signalling (FSK, CCSK) recovers the lost decibels
    - Where real links sit: ACARS, Link 16, UAT, ADS-B, VDL Mode 2, and the coherent exceptions (HFDL, satcom, LDACS)

    **Assumes:** [The End-to-End Model of an Airborne Link](airborne-end-to-end.md), [Detection and Bit Error Rate](../communication/detection-and-ber.md).

---

## 1. The phase reference problem

A **coherent** receiver compares the received signal with a local copy of the carrier, locked in phase. In white noise this is the
best possible receiver: coherent BPSK needs about **9.6 dB** of Eb/N0 for a bit error rate of 10⁻⁵. But the reference has to come
from somewhere: a pilot signal, a phase-locked loop, or decisions on past symbols. On an aircraft:

- the phase turns at the **Doppler frequency** (kilohertz), and its rate changes in every manoeuvre (Doppler rate);
- transmissions are often **short bursts** (a TDMA slot, a squitter) with little time to lock a loop;
- the oscillators are disturbed by **vibration** (microphonics), adding phase noise;
- frequency **hopping** gives every hop a new, unknown phase.

A **differential** receiver uses the previous symbol as the reference, and a **non-coherent** receiver measures only energy (which
of several tones or codes was sent), ignoring phase entirely. Both pay a modest price in clean conditions and gain robustness.

<div class="nf-demo" data-demo="a-nc"></div>

Things to try:

- **Defaults (perfect references).** For BER 10⁻⁵: coherent BPSK/MSK **9.6 dB**, differential DBPSK **10.4 dB**, non-coherent binary
  FSK **13.4 dB**, non-coherent 8-FSK **9.1 dB**, 32-ary orthogonal **7.4 dB**. Binary non-coherent FSK is the most expensive, but
  larger alphabets beat coherent BPSK.
- **Residual phase error 20° RMS.** The coherent curve now needs **14.9 dB** and heads for an error floor: an imperfect reference is
  worse than no reference at all.
- **Frequency offset × symbol time 0.05.** DBPSK needs **10.8 dB**; at **0.1** it needs **12.2 dB**. Differential detection is
  robust to a slowly drifting phase, but not to a large uncorrected offset, which is why airborne receivers remove most of the
  Doppler first and keep symbols short.

## 2. Getting the decibels back: M-ary orthogonal signalling

A non-coherent receiver for M orthogonal signals (M tones, or M orthogonal codes) correlates against all M and picks the largest.
Each decision carries log2(M) bits, so the energy per decision grows with M while the noise competition grows only slowly.
**Link 16** uses exactly this idea: **CCSK** maps 5 bits to one of 32 cyclic shifts of a 32-chip sequence, detected
non-coherently, transmitted as MSK chips at 5 Mchip/s (see [Link 16](../tactical-links/link-16.md)). The price is bandwidth: 32
chips for 5 bits.

## 3. Where real aeronautical links sit

| Link | Modulation | Detection | Notes |
|---|---|---|---|
| **ACARS** (VHF) | 2400 b/s MSK on an AM carrier | non-coherent (tone detection after AM) | designed in the 1970s to reuse AM voice radios |
| **VDL Mode 2** | D8PSK, 10.5 kbaud, 31.5 kb/s | differentially coherent | 3 bits per symbol in a 25 kHz channel |
| **Mode S / 1090ES ADS-B** (downlink) | pulse-position modulation, 1 Mb/s | non-coherent (envelope) | works with any Doppler and cheap receivers |
| **Mode S uplink** (1030 MHz) | DPSK, 4 Mb/s | differential | |
| **UAT** (978 MHz) | binary CPFSK, h = 0.6, 1.04 Mb/s | non-coherent / discriminator | |
| **Link 16** | CCSK + MSK chips, hopped | non-coherent | 51 frequencies, 77 000 hops/s |
| **HAVE QUICK, SINCGARS** | AM / FM voice, hopped | non-coherent | frequency hopping voice |
| **HFDL** | BPSK to 8PSK with training sequences | coherent with equalisation | the HF channel needs an equaliser anyway |
| **Satcom (Inmarsat, Iridium)** | QPSK and higher, coded | coherent | continuous carriers, small Doppler after pre-correction |
| **LDACS** (L-band, future) | OFDM with QPSK to 64-QAM | coherent with pilots | high capacity in the DME band gaps |
| **CDL** (wideband sensor links) | QPSK / OQPSK and higher | coherent | high rate, directional antennas |

So the honest summary is: **non-coherent and differential detection dominate where links are bursty, hopped, low to medium rate,
cheap or hostile** (most tactical and surveillance links, legacy civil data). Where the need is **capacity**, modern links accept the
cost of pilots and tracking loops and go coherent, with OFDM or single-carrier QAM. The trend is towards coherent links as digital
signal processing makes the phase reference cheaper, but the waveforms that must work every time, for every aircraft, remain
non-coherent.

??? note "The maths: error probabilities"
    In AWGN with $\gamma = E_b/N_0$: coherent BPSK $P_b = Q(\sqrt{2\gamma})$; DBPSK $P_b = \tfrac12 e^{-\gamma}$; non-coherent
    binary FSK $P_b = \tfrac12 e^{-\gamma/2}$. For $M$-ary orthogonal non-coherent signalling with $k = \log_2 M$ and
    $\gamma_s = k\gamma$,
    $$ P_s = \sum_{n=1}^{M-1} (-1)^{n+1}\binom{M-1}{n}\frac{1}{n+1}\exp\Big(-\frac{n}{n+1}\gamma_s\Big), \qquad P_b = \frac{M/2}{M-1}P_s. $$
    A Gaussian phase error $\phi$ with RMS $\sigma$ reduces the coherent decision distance to $\sqrt{2\gamma}\cos\phi$; averaging
    $Q(\sqrt{2\gamma}\cos\phi)$ over $\phi$ gives the floor seen in the demo. A frequency offset $\Delta f$ rotates successive
    symbols by $2\pi\Delta f T$, reducing the useful part of the DBPSK decision statistic by $\cos(2\pi\Delta f T)$.

## Further reading

- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008.
- M. K. Simon and M.-S. Alouini, *Digital Communication over Fading Channels*, 2nd ed., Wiley, 2005.
- ICAO Annex 10, *Aeronautical Telecommunications*, Volume III (communication systems: VDL, HFDL, UAT, AMS(R)S) and Volume IV (surveillance: Mode S, 1090ES).
- RTCA DO-282B, *MOPS for Universal Access Transceiver (UAT) ADS-B*; RTCA DO-260B, *MOPS for 1090 MHz Extended Squitter ADS-B and TIS-B*.

---

:octicons-arrow-left-24: [The End-to-End Model of an Airborne Link](airborne-end-to-end.md) &nbsp;·&nbsp; [Spectra After the Amplifier: Constant Envelope versus Linear Modulation](constant-envelope-spectra.md) :octicons-arrow-right-24:
