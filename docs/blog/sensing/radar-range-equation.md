---
title: "The Radar Range Equation"
description: "How far a radar can see: transmit power, antenna gain, wavelength, target size, noise and integration. Interactive SNR-versus-range calculator."
---

# The Radar Range Equation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - The **radar range equation** and its $1/R^4$ law
    - **Noise**: why bandwidth and noise figure matter
    - **Integration**: how many pulses buy how much range

    **Assumes:** [The Radar Chain, End to End](radar-block-diagram.md).

---

## 1. Following the power

The transmitter radiates peak power $P_t$ through an antenna of gain $G$. At range $R$ the power density is
$P_t G / 4\pi R^2$. A target of radar cross section $\sigma$ intercepts and re-radiates $\sigma$ times that density;
back at the radar it has spread again by $4\pi R^2$, and an antenna of effective area $A_e = G\lambda^2/4\pi$ collects it:

$$
P_r = \frac{P_t\, G^2 \lambda^2\, \sigma}{(4\pi)^3 R^4}.
$$

The receiver adds thermal noise $k T_0 B F$ (Boltzmann constant, 290 K, bandwidth, noise figure), so the single-pulse SNR is

$$
\mathrm{SNR}_1 = \frac{P_t\, G^2 \lambda^2\, \sigma}{(4\pi)^3 R^4\, k T_0 B F L},
$$

with $L$ collecting the losses. The $R^4$ dominates everything: double the range and the echo is 12 dB weaker.

<div class="nf-demo" data-demo="radar-eq"></div>

Things to try:

- **Integrate more pulses.** 32 pulses add 15 dB, but the range grows only by $32^{1/4} \approx 2.4$.
- **Shrink the target.** From 1 m² to 0.01 m² (a small drone) the range falls by $100^{1/4} \approx 3.2$.
- **Raise the frequency at constant antenna gain.** The range falls because the antenna's effective area $G\lambda^2/4\pi$ shrinks. (At constant antenna *size* the gain rises as $1/\lambda^2$ and the trend reverses.)
- **Widen the bandwidth.** More noise, but [pulse compression](pulse-compression.md) gives that bandwidth back as range resolution without losing SNR, as long as the pulse energy stays the same.

## 2. Energy, not power

Detection depends on **energy on target**: peak power × pulse length × number of pulses. That is why radars use long
pulses and many of them, and why the next posts are about getting resolution back from a long pulse
([pulse compression](pulse-compression.md)) and adding pulses coherently ([Doppler processing](doppler-processing.md)).

??? note "The maths: required SNR and maximum range"
    For a non-fluctuating target, Albersheim's approximation gives the single-pulse SNR (dB) needed for detection probability
    $P_D$ and false-alarm probability $P_{FA}$:

    $$
    \mathrm{SNR}_\text{dB} \approx A + 0.12AB + 1.7B,\quad A = \ln\frac{0.62}{P_{FA}},\quad B = \ln\frac{P_D}{1-P_D}.
    $$

    For $P_D = 0.9$, $P_{FA} = 10^{-6}$ this is about 13.2 dB. Setting the SNR equal to it and solving for $R$:

    $$
    R_\text{max} = \left[\frac{P_t G^2\lambda^2\sigma\, M}{(4\pi)^3 k T_0 B F L\, \mathrm{SNR}_\text{req}}\right]^{1/4},
    $$

    where $M$ pulses are integrated coherently. Fluctuating targets (Swerling models) need several dB more.

## Further reading

- M. I. Skolnik, *Introduction to Radar Systems*, 3rd ed., McGraw-Hill, 2001, ch. 2.
- D. K. Barton, *Radar Equations for Modern Radar*, Artech House, 2013.
- W. J. Albersheim, "A closed-form approximation to Robertson's detection characteristics," *Proc. IEEE*, vol. 69, no. 7, 1981.

---

:octicons-arrow-left-24: [The Radar Chain, End to End](radar-block-diagram.md) &nbsp;·&nbsp; [Pulses, PRF and Ambiguity](radar-waveforms-prf.md) :octicons-arrow-right-24:
