---
title: "Pulses, PRF and Ambiguity"
description: "Pulse width, pulse repetition frequency and duty cycle; why a pulsed radar cannot measure both long ranges and high velocities without ambiguity. Interactive time line."
---

# Pulses, PRF and Ambiguity

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - The **pulse train**: pulse width, PRI, PRF, duty cycle
    - **Range ambiguity**: echoes that arrive after the next pulse
    - **Velocity ambiguity**: Doppler is sampled once per pulse
    - Low, medium and high PRF, and how radars resolve ambiguities

    **Assumes:** [The Radar Range Equation](radar-range-equation.md).

---

## 1. The pulse train

A pulsed radar sends a pulse of width $\tau$ every pulse repetition interval $T_r$ (PRF $= 1/T_r$), and listens in
between. The **duty cycle** $\tau/T_r$, typically 0.1–20%, sets the average power: $P_\text{avg} = P_t\,\tau/T_r$.

The PRF also sets what the radar can measure without ambiguity:

- **Range.** An echo is assigned to the most recent pulse. If it takes longer than $T_r$ to return, it is read as a short
  range: everything is known only modulo $R_{ua} = c/(2\,\text{PRF})$.
- **Velocity.** Doppler is measured from the phase change between pulses, so it is sampled at the PRF and known only modulo
  the PRF: velocities modulo $2v_{ua} = \lambda\,\text{PRF}/2$.

<div class="nf-demo" data-demo="prf"></div>

Things to try:

- **Low PRF (1 kHz).** Range is unambiguous to 150 km, but at 10 GHz velocity is unambiguous only to ±7.5 m/s: any aircraft aliases.
- **High PRF (100 kHz).** Velocity is unambiguous to ±750 m/s, but the range repeats every 1.5 km.
- **No PRF gives both.** The product $R_{ua}\, v_{ua} = c\lambda/8$ is fixed by the carrier.

## 2. Low, medium and high PRF

| PRF | Range | Velocity | Typical use |
|---|---|---|---|
| Low | unambiguous | ambiguous | surveillance, mapping, ground moving targets |
| Medium | ambiguous | ambiguous | airborne fire control (all-aspect detection) |
| High | ambiguous | unambiguous | long-range detection of fast closing targets |

Ambiguities are resolved by changing the PRF from one burst to the next (**PRF staggering**): a true range or velocity
stays put, while its aliases move. Comparing a few PRFs (the Chinese remainder theorem in practice) recovers the true value.

## Further reading

- G. W. Stimson, *Introduction to Airborne Radar*, 2nd ed., SciTech, 1998.
- C. Alabaster, *Pulse Doppler Radar: Principles, Technology, Applications*, SciTech, 2012.

---

:octicons-arrow-left-24: [The Radar Range Equation](radar-range-equation.md) &nbsp;·&nbsp; [The Receiver and IQ Demodulation](iq-demodulation.md) :octicons-arrow-right-24:
