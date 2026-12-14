---
title: "Pulse Compression and the Matched Filter"
description: "How a long, low-power pulse can have the range resolution of a short one: chirps, the matched filter, time-bandwidth product and range sidelobes. Interactive two-target demo."
---

# Pulse Compression and the Matched Filter

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - The **energy–resolution trade-off** of a plain pulse
    - The **chirp** (linear FM) and its **matched filter**
    - **Compression ratio** $B\tau$, SNR gain and **range sidelobes**

    **Assumes:** [The Receiver and IQ Demodulation](iq-demodulation.md).

---

## 1. The dilemma

A plain rectangular pulse of width $\tau$ gives a range resolution of $c\tau/2$: 1 µs gives 150 m. For fine resolution
the pulse must be short, but a short pulse carries little energy unless the peak power is huge. Radars escape the
dilemma by **modulating** a long pulse so that its bandwidth $B$ is much larger than $1/\tau$, and then compressing it in
the receiver.

The usual modulation is the **linear FM chirp**: the frequency sweeps $B$ hertz during the pulse. The receiver correlates
the echo with a copy of the transmitted chirp (the **matched filter**), and each echo collapses into a peak of width about
$1/B$, i.e. a range resolution of

$$
\Delta R = \frac{c}{2B},
$$

independent of the pulse length. The pulse is compressed by the **time–bandwidth product** $B\tau$, and the SNR gain of the
matched filter is the full pulse energy, the same as for a plain pulse of the same length.

<div class="nf-demo" data-demo="pulse-comp"></div>

Things to try:

- **Plain rectangular pulse, 10 µs.** Its resolution is 1.5 km: the two targets 40 m apart merge into one wide triangle.
- **Chirp, 10 MHz.** The same pulse now resolves them (15 m resolution), with the same energy.
- **Window off.** The peaks get sharper but the range sidelobes rise to −13 dB, high enough to hide a weak target next to a strong one. A Hamming window lowers them to about −40 dB at the cost of about 1.3 dB SNR and 30–50% wider peaks.
- **Low SNR.** At −15 dB per sample the echo is invisible in the raw data, but after the matched filter it stands out.

## 2. Other waveforms

| Waveform | Resolution | Notes |
|---|---|---|
| Plain pulse | $c\tau/2$ | simple; resolution and energy tied together |
| Linear FM (chirp) | $c/2B$ | tolerant of Doppler, but range and Doppler are coupled |
| Phase codes (Barker, polyphase) | $c/2B$ | low sidelobes; sensitive to Doppler |
| Stepped frequency | $c/2B_\text{total}$ | wide bandwidth from narrowband pulses |

The [ambiguity function](ambiguity-function.md) compares these waveforms when the echo also has a Doppler shift, and [Phase-Coded Waveforms](phase-coded-waveforms.md) looks at codes in detail.

FMCW radars use the same chirp, but continuously and with a much simpler receiver: see [FMCW Radar](fmcw-radar.md).

??? note "The maths: matched filter and SNR gain"
    For a known signal $s(t)$ in white noise of density $N_0$, the filter $h(t) = s^*(-t)$ maximises the output SNR, which is

    $$
    \mathrm{SNR}_\text{out} = \frac{2E}{N_0},\qquad E = \int |s(t)|^2\,\mathrm dt,
    $$

    i.e. it depends only on the **energy**, not on the shape. For a chirp $s(t) = e^{j\pi (B/\tau) t^2}$, $|t|\le\tau/2$,
    the output is approximately $\tau\,\mathrm{sinc}(B t)$ for $B\tau \gg 1$: a peak $1/B$ wide, compressed by $B\tau$.

## Further reading

- N. Levanon and E. Mozeson, *Radar Signals*, Wiley, 2004.
- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014, ch. 4.

---

:octicons-arrow-left-24: [The Receiver and IQ Demodulation](iq-demodulation.md) &nbsp;·&nbsp; [Doppler Processing and the Range–Doppler Map](doppler-processing.md) :octicons-arrow-right-24:
