---
title: "Spectra After the Amplifier: Constant Envelope versus Linear Modulation"
description: "Why airborne transmitters run their power amplifiers near saturation, what that does to the spectrum of linear modulations (spectral regrowth), and how MSK, GMSK and CPFSK keep their shape. Interactive spectra with 99 % bandwidth, out-of-band power and peak-to-average ratio."
---

# Spectra After the Amplifier: Constant Envelope versus Linear Modulation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 8 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - **Power-amplifier efficiency** and why it matters more on an aircraft
    - **Spectral regrowth**: what a saturated amplifier does to QPSK, OQPSK and D8PSK
    - **Continuous-phase modulation**: MSK, GMSK and CPFSK spectra, 99 % bandwidth and sidelobes
    - Reading spectrum figures: main lobe, sidelobe roll-off, adjacent-channel power, PAPR

    **Assumes:** [Why Airborne Links Favour Non-Coherent Modulation](noncoherent-modulation.md), [Pulse Shaping](../communication/pulse-shaping.md).

---

## 1. Efficiency is heat

A power amplifier (PA) converts DC power into RF power with an efficiency that is highest **at saturation** and falls quickly when
it is backed off. A 50 W transmitter at 50 % efficiency dissipates 50 W of heat; at 20 % efficiency (a linear amplifier backed off
for a high peak-to-average signal) it dissipates 200 W. On an aircraft that heat must be carried away through thin air or a cold
wall, and the prime power comes from engine-driven generators. So airborne waveforms are designed to let the PA run hard.

A signal whose **envelope is constant** (all the information in the phase) passes through a saturated amplifier unchanged. A
**linear** modulation (QPSK or QAM filtered with a root-raised-cosine pulse) has envelope peaks; the amplifier clips them, and the
clipping spreads energy into neighbouring channels (**spectral regrowth**).

<div class="nf-demo" data-demo="a-spec"></div>

Things to try:

- **Defaults (MSK versus QPSK RRC α = 0.35, back-off 2 dB).** MSK: peak-to-average **0 dB**, 99 % bandwidth **1.19 Rb**, power beyond
  ±1.5 Rb **−29.9 dB**. QPSK: PAPR **3.8 dB**, 99 % bandwidth **0.59 Rb**: QPSK is twice as compact in its main lobe, but its
  skirts have started to grow.
- **Back-off −3 dB (overdriven).** QPSK's 99 % bandwidth widens to **0.75 Rb** and the out-of-band power rises: the "shoulders"
  in the spectrum are regrowth. MSK does not change at all.
- **Back-off 10 dB.** QPSK is clean again (**−60 dB** out of band), but the amplifier now delivers a fraction of its rating at poor
  efficiency.
- **GMSK BT = 0.3 versus D8PSK (VDL Mode 2-like).** GMSK's Gaussian pre-filter smooths the phase: out-of-band power **−80 dB**
  with a constant envelope. D8PSK is more bandwidth-efficient (99 % bandwidth **0.47 Rb**) but has a 3 dB PAPR.
- **BPSK with rectangular pulses.** Sidelobes fall slowly (only **−12 dB** beyond ±1.5 Rb, 99 % bandwidth near 7 Rb): abrupt phase
  jumps are spectrally expensive, which is why airborne waveforms use continuous phase.
- **CPFSK h = 0.6 (UAT-like) versus GMSK BT = 0.5.** A larger modulation index widens the spectrum (**1.63 Rb**) but separates
  the two tones more for a simple discriminator receiver.

## 2. The continuous-phase family

| Waveform | Phase path | Envelope | Main lobe | Where used |
|---|---|---|---|---|
| **MSK** | linear ±90° per bit | constant | ±0.75 Rb, sidelobes fall as 1/f⁴ | Link 16 chips, ACARS (on AM), many tactical links |
| **GMSK** | Gaussian-filtered MSK | constant | narrower (BT = 0.3: about 0.9 Rb at 99 %) | GSM, military narrowband data, satellite telemetry |
| **CPFSK, h ≠ 0.5** | linear, index h | constant | wider for larger h | UAT (h = 0.6), telemetry |
| **OQPSK** | quadrature offset by half a symbol | small ripple (no zero crossings) | as QPSK | satcom, CDL, telemetry |
| **QPSK / D8PSK with RRC** | jumps, filtered | varies (PAPR 3 to 4 dB) | compact | VDL Mode 2, satcom, HFDL |

GMSK with a smaller BT trades a little **intersymbol interference** (and about 1 dB of Eb/N0 in a simple receiver) for a much
cleaner spectrum. OQPSK is the linear modulation's compromise: offsetting I and Q by half a symbol avoids passing through zero
amplitude, so clipping hurts less.

## 3. Reading a spectrum figure

- **Main lobe width** sets how close channels can be packed.
- **Sidelobe roll-off** decides adjacent-channel interference; on an aircraft, the adjacent channel may be another radio's
  receiver a few metres away ([co-site interference](cosite-interference.md)).
- **99 % bandwidth** is what regulators often specify (occupied bandwidth); spectral masks set the allowed out-of-band levels.
- **PAPR** tells how much back-off the amplifier needs: roughly the PAPR plus a safety margin.

??? note "The maths: CPM, Rapp amplifier and spectral measures"
    A continuous-phase modulation has $s(t) = \exp\{j 2\pi h \sum_k a_k q(t - kT)\}$, where $q(t)$ is the phase pulse (the
    integral of the frequency pulse). MSK uses a rectangular frequency pulse of one bit and $h = 1/2$; GMSK convolves it with a
    Gaussian of bandwidth-time product $BT$. The Rapp model of a solid-state amplifier maps input amplitude $A$ to output
    $A / (1 + (A/A_{sat})^{2p})^{1/2p}$ with smoothness $p$ (2 in the demo); phase distortion is neglected. The power spectral
    density is estimated by Welch's method (Hann window, 50 % overlap); the 99 % bandwidth is the width of the band containing
    99 % of the power, and PAPR $= \max|s|^2/\mathbb{E}|s|^2$.

## Further reading

- J. B. Anderson, T. Aulin and C.-E. Sundberg, *Digital Phase Modulation*, Plenum, 1986 (continuous-phase modulation).
- K. Murota and K. Hirade, "GMSK modulation for digital mobile radio telephony," *IEEE Trans. Commun.*, vol. 29, no. 7, 1981.
- C. Rapp, "Effects of HPA-nonlinearity on a 4-DPSK/OFDM-signal for a digital sound broadcasting system," *Proc. 2nd European Conf. on Satellite Communications*, 1991.
- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008.
- ICAO Annex 10, *Aeronautical Telecommunications*, Volume III (communication systems: VDL, HFDL, UAT, AMS(R)S) and Volume IV (surveillance: Mode S, 1090ES).

---

:octicons-arrow-left-24: [Why Airborne Links Favour Non-Coherent Modulation](noncoherent-modulation.md) &nbsp;·&nbsp; [Burst Synchronisation Under Doppler](burst-synchronization.md) :octicons-arrow-right-24:
