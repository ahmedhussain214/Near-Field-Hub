---
title: "The Receiver and IQ Demodulation"
description: "Why radar receivers produce two channels, in phase and in quadrature, and why the complex sample I + jQ is what makes Doppler and coherent processing possible. Interactive phasor demo."
---

# The Receiver and IQ Demodulation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - **Down-conversion**: from the carrier to baseband
    - **I and Q**: the echo as a complex number with amplitude and phase
    - Why a single channel cannot tell **approaching from receding**

    **Assumes:** [Pulses, PRF and Ambiguity](radar-waveforms-prf.md).

---

## 1. From the carrier to baseband

The echo arrives at the carrier frequency (gigahertz), but all the information is in its **envelope** and its **phase**
relative to the transmitted signal. The receiver first amplifies it with a low-noise amplifier (LNA), then mixes it with
the transmitter's own reference (the local oscillator) and with a copy shifted by 90°:

$$
I(t) = \mathrm{LPF}\{r(t)\cos 2\pi f_c t\},\qquad Q(t) = -\mathrm{LPF}\{r(t)\sin 2\pi f_c t\}.
$$

The pair forms one **complex** sample $I + jQ = A\,e^{j\phi}$: its magnitude is the echo amplitude and its angle is the
echo phase, $\phi = -4\pi R/\lambda + \text{constant}$. A change of range by $\lambda/2$ (1.5 cm at 10 GHz) turns the phase
by a full cycle.

<div class="nf-demo" data-demo="iq"></div>

Things to try:

- **Positive Doppler.** The phasor turns counter-clockwise: the target is approaching and the range shrinks.
- **Negative Doppler.** It turns clockwise.
- **Real only.** With only the I channel, the sample just swings back and forth along the axis. Its spectrum has two mirror peaks: the radar can measure the speed but not its sign, and a target can be hidden behind the mirror image of clutter.

## 2. In practice

- **IQ imbalance.** If the two channels differ in gain or are not exactly 90° apart, a weak mirror image appears at $-f_D$. Calibration keeps it 30–40 dB down.
- **Digital IQ.** Modern receivers often sample at an intermediate frequency and form I and Q digitally, which avoids the imbalance.
- **Sampling.** The ADC samples I and Q at a rate of at least the signal bandwidth. Each sample covers $c/(2f_s)$ of range: a **range bin**.

??? note "The maths: why the complex sample resolves the sign"
    A target with Doppler $f_D$ gives, pulse to pulse, $x_m = A e^{j(2\pi f_D m T_r + \phi_0)}$, a single spectral line
    at $+f_D$. The I channel alone is $\mathrm{Re}\{x_m\} = \tfrac{A}{2}\left(e^{j(\cdot)} + e^{-j(\cdot)}\right)$:
    two lines at $\pm f_D$ of equal strength, so $f_D$ and $-f_D$ cannot be told apart.

## Further reading

- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014, ch. 3.
- M. I. Skolnik (ed.), *Radar Handbook*, 3rd ed., McGraw-Hill, 2008, ch. 6.

---

:octicons-arrow-left-24: [Pulses, PRF and Ambiguity](radar-waveforms-prf.md) &nbsp;·&nbsp; [Pulse Compression and the Matched Filter](pulse-compression.md) :octicons-arrow-right-24:
