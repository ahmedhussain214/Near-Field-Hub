---
title: "The Radar Chain, End to End"
description: "The blocks of a pulsed radar, from waveform generator to detector, and what the signal looks like at each one. Click through a simulated radar with two targets buried in noise."
---

# The Radar Chain, End to End

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - The **transmit** chain: waveform, power amplifier, antenna
    - The **receive** chain: low-noise amplifier, IQ demodulation, sampling
    - The **signal processing** chain: pulse compression, Doppler processing, detection
    - Where each gain in SNR comes from

    **Assumes:** [What a Radar Measures](radar-introduction.md).

---

## 1. The blocks

A pulsed radar is a chain of blocks. The demo below simulates one: a 10 GHz radar with a 10 µs chirp of 10 MHz bandwidth,
32 pulses at a 10 kHz pulse repetition frequency (PRF), and two moving targets whose echoes are **weaker than the noise**
in every individual sample. Click a block to see the signal at that point.

<div class="nf-demo" data-demo="radar-chain"></div>

| Block | What it does | Post |
|---|---|---|
| Waveform generator | makes the pulse shape, often a chirp, from a stable reference | [Pulses and PRF](radar-waveforms-prf.md), [Pulse Compression](pulse-compression.md) |
| Transmitter | amplifies it to high peak power and gates it into a pulse train | [Pulses and PRF](radar-waveforms-prf.md) |
| Antenna | concentrates power in one direction; on receive, an array also measures angle | [Angle Estimation](angle-estimation.md) |
| Target and channel | delay $2R/c$, Doppler, attenuation $\propto 1/R^4$ | [Range Equation](radar-range-equation.md) |
| Receiver (LNA) | amplifies the echo while adding as little noise as possible | [Range Equation](radar-range-equation.md) |
| IQ demodulator | mixes down to complex baseband using the same reference as the transmitter | [IQ Demodulation](iq-demodulation.md) |
| ADC | samples I and Q; each sample is a range bin | [Data cube](../imaging/radar-data-cube.md) |
| Pulse compression | matched filter: long pulse in, sharp peak out | [Pulse Compression](pulse-compression.md) |
| Doppler processing | FFT across pulses: separates echoes by velocity, removes clutter | [Doppler Processing](doppler-processing.md), [Clutter and MTI](clutter-and-mti.md) |
| Detector | adaptive threshold with a constant false-alarm rate | [CFAR Detection](cfar-detection.md) |

Things to try:

- **Receiver (LNA)**: the targets are invisible. Nothing in the raw data says where they are.
- **Pulse compression**: one pulse is already enough to see them, because the matched filter adds the energy of the whole 10 µs pulse into one range cell (about 23 dB of gain).
- **Doppler processing**: 32 pulses add another 15 dB and separate the targets by velocity.
- **CFAR detector**: two detections, at the right range and velocity.

## 2. One clock for everything

The transmitter and the receiver use the **same** stable oscillator (the exciter or synthesiser). That is what makes the
radar **coherent**: the phase of each echo is measured against the phase of what was sent, so the tiny pulse-to-pulse
phase changes caused by motion can be measured. Phase noise in this oscillator directly limits how well slow targets can
be separated from strong clutter.

## 3. Where the SNR comes from

The detection decision needs roughly 13 dB of SNR. In this simulation each echo sample starts 5–9 dB **below** the noise:

| Step | Gain |
|---|---|
| Matched filter over the pulse (200 samples) | ≈ 23 dB minus about 1.3 dB window loss |
| Coherent integration over 32 pulses | ≈ 15 dB minus about 1.3 dB window loss |
| Total | ≈ 35 dB |

The same ladder of gains, with different numbers, is at the heart of every radar from automotive sensors to air surveillance.

??? note "The maths: the signal at each stage"
    Transmitted pulse $s(t)$; echo of pulse $m$ from a target at range $R$ and radial velocity $v$, after IQ demodulation:

    $$
    x_m(t) = a\, s\!\left(t - \tfrac{2R}{c}\right) e^{-j4\pi R/\lambda}\, e^{j2\pi f_D m T_r} + n_m(t).
    $$

    Pulse compression: $y_m(t) = \int x_m(u)\, s^*(u - t)\,\mathrm du$, peaking at $t = 2R/c$.
    Doppler processing: $Y(t, f) = \sum_m w_m\, y_m(t)\, e^{-j2\pi f m T_r}$, peaking at $f = f_D$.
    Detection: declare a target where $|Y|^2$ exceeds $\alpha$ times the local noise estimate.

## Further reading

- G. W. Stimson, *Introduction to Airborne Radar*, 2nd ed., SciTech, 1998.
- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014.

---

:octicons-arrow-left-24: [What a Radar Measures](radar-introduction.md) &nbsp;·&nbsp; [The Radar Range Equation](radar-range-equation.md) :octicons-arrow-right-24:
