---
title: "What a Radar Measures"
description: "Radar in one picture: an echo's delay gives range, its strength depends on size and distance, and its Doppler shift gives radial velocity. Interactive pulse-and-echo animation."
---

# What a Radar Measures

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - How an echo's **delay** gives range: $R = c\tau/2$
    - Why the echo is so **weak**: power falls as $1/R^4$
    - How the **Doppler shift** gives radial velocity: $f_D = 2v/\lambda$
    - What the rest of this series covers

---

## 1. Send, listen, measure

A radar transmits a short burst of radio energy and listens. Anything that reflects radio waves (an aircraft, a car, a
person, raindrops, the ground) sends a small part of that energy back. Three properties of the echo carry the information:

| Property of the echo | What it tells us | Relation |
|---|---|---|
| **Delay** $\tau$ | distance (range) | $R = c\,\tau/2$: the wave travels there and back |
| **Strength** | size and reflectivity (radar cross section, RCS) | power $\propto \sigma/R^4$ |
| **Frequency shift** $f_D$ | radial velocity | $f_D = 2v/\lambda$ |
| **Direction of arrival** | angle | from the antenna beam or an array |

<div class="nf-demo" data-demo="radar-intro"></div>

Things to try:

- **Move the target out.** The echo arrives later (6.7 µs per kilometre) and becomes much weaker: doubling the range divides the echo power by 16.
- **Change the RCS.** A large ship can have an RCS of 10⁴ m² (+40 dBsm); a small drone about 0.01 m² (−20 dBsm). That 60 dB difference is the same as moving the target 30 times further away.
- **Change the velocity.** At 10 GHz, 100 m/s gives a Doppler shift of 6.7 kHz, about one millionth of the carrier frequency. It is too small to see within one pulse, so radars measure it as a phase change **from pulse to pulse** ([Doppler Processing](doppler-processing.md)).

## 2. Why radar is hard

The echo is weak and it is not alone. Thermal noise in the receiver, reflections from the ground and the sea (clutter),
interference and deliberate jamming all compete with it. Almost everything in a radar receiver exists to pull a weak echo
out of that background: long pulses that are then **compressed**, many pulses **integrated** coherently, clutter
**cancelled** by its Doppler, and thresholds that **adapt** to the background.

## 3. The plan of this series

1. [The radar chain, end to end](radar-block-diagram.md): the blocks, in the order the signal passes through them.
2. One post per block: [range equation](radar-range-equation.md), [pulses and PRF](radar-waveforms-prf.md),
   [IQ receiver](iq-demodulation.md), [pulse compression](pulse-compression.md), [Doppler processing](doppler-processing.md),
   [clutter and MTI](clutter-and-mti.md), [CFAR detection](cfar-detection.md), [angle estimation](angle-estimation.md).
3. Two widely used systems: [FMCW radar](fmcw-radar.md) and [STAP](stap.md) for airborne radar.
4. Waveforms and MIMO: the [ambiguity function](ambiguity-function.md), [phase codes](phase-coded-waveforms.md), [OFDM radar](ofdm-radar.md), the [MIMO virtual array](mimo-radar.md) and [how MIMO transmitters are separated](mimo-waveform-separation.md).
5. What changes with a **large aperture** ([near-field radar](near-field-radar.md)), and applications: drones, vital signs and in-cabin sensing.

??? note "The maths: delay and Doppler of a moving point target"
    A target at range $R(t) = R_0 - v t$ (approaching at radial speed $v$) returns the transmitted signal $s(t)$ as

    $$
    r(t) = a\, s\!\left(t - \tfrac{2R(t)}{c}\right) \approx a\, s(t - \tau)\, e^{j 2\pi f_D t}\, e^{-j 4\pi R_0/\lambda},
    \qquad \tau = \frac{2R_0}{c},\quad f_D = \frac{2v}{\lambda},
    $$

    after removing the carrier. The approximation holds when the target moves much less than a range cell during the pulse,
    which is almost always the case.

## Further reading

- M. I. Skolnik, *Introduction to Radar Systems*, 3rd ed., McGraw-Hill, 2001.
- M. A. Richards, J. A. Scheer and W. A. Holm (eds.), *Principles of Modern Radar: Basic Principles*, SciTech, 2010.

---

[The Radar Chain, End to End](radar-block-diagram.md) :octicons-arrow-right-24:
