---
title: "Delay Spread and Coherence Bandwidth"
description: "Echoes arriving at different delays make the channel frequency-selective. The power-delay profile, RMS delay spread and coherence bandwidth, with a demo."
---

# Delay Spread and Coherence Bandwidth

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **power-delay profile** and the **RMS delay spread** στ
    - How echoes in time become **fades in frequency**
    - The **coherence bandwidth** Bc ≈ 1/(5στ)
    - When a channel is **flat** and when it is **frequency-selective**

    **Assumes:** [Rayleigh and Rician Fading](rayleigh-rician-fading.md).

---

## 1. Echoes in time

In [Rayleigh fading](rayleigh-rician-fading.md) all paths arrived at essentially the same time. In reality longer paths arrive
later: an extra 30 m is an extra 100 ns. The channel is a set of echoes, its **impulse response**, and the average power
of the echoes against delay is the **power-delay profile** (PDP). One number summarises its length: the **RMS delay spread**
$\sigma_\tau$, the standard deviation of delay weighted by power.

| Environment | RMS delay spread, order of magnitude |
|---|---|
| Indoor office | 10 to 50 ns |
| Urban microcell | 50 to 300 ns |
| Urban macrocell | 0.1 to 1 µs |
| Hilly terrain | several µs |

## 2. Echoes in time are fades in frequency

Two echoes $\Delta\tau$ apart add in phase at some frequencies and cancel at others, with a period $1/\Delta\tau$ in frequency.
Many echoes give an irregular pattern of fades. The **coherence bandwidth** $B_c$ is the frequency separation over which the
channel stays roughly the same. It is inversely proportional to the delay spread:

$$
B_c \approx \frac{1}{5\,\sigma_\tau}.
$$

<div class="nf-demo" data-demo="c-delay"></div>

Things to try:

- **Defaults** (στ = 100 ns, B = 20 MHz): Bc ≈ 2 MHz, ten times smaller than the band. The gain varies by tens of dB across the
  band: the channel is **frequency-selective**.
- **Shrink the band to 0.3 MHz and στ to 20 ns**: the band sits inside one coherence bandwidth, the gain varies by about 1 dB,
  and the channel is **flat**: a single complex number $h$, as in [Rayleigh fading](rayleigh-rician-fading.md).
- **Press New channel**: the fades move, but their typical spacing stays near Bc.

## 3. Flat or selective: two views of the same rule

Compare the signal bandwidth $B$ with $B_c$, or equivalently the symbol length $T_s \approx 1/B$ with $\sigma_\tau$:

| | Flat fading | Frequency-selective fading |
|---|---|---|
| Frequency view | $B \ll B_c$ | $B \gtrsim B_c$ |
| Time view | $\sigma_\tau \ll T_s$ | $\sigma_\tau \gtrsim T_s$ |
| Effect | one complex gain per symbol | each symbol smears into the next (**inter-symbol interference**) |

Wideband systems are almost always frequency-selective: 100 MHz at στ = 300 ns gives B/Bc = 150. The two standard remedies are
an **equalizer** (see [Channel Estimation and Equalization](channel-estimation-equalization.md)) or **OFDM**, which splits the
band into many narrow subcarriers, each flat ([ISI and OFDM](index.md), Part 3).

??? note "The maths: PDP, delay spread and frequency correlation"
    A tapped-delay-line channel and its frequency response:

    $$
    h(\tau) = \sum_{l} a_l\,\delta(\tau - \tau_l),\qquad H(f) = \sum_l a_l\,e^{-j2\pi f\tau_l}.
    $$

    With PDP $P(\tau_l) = \mathbb E|a_l|^2$, the **mean excess delay** and the **RMS delay spread** are

    $$
    \bar\tau = \frac{\sum_l P(\tau_l)\,\tau_l}{\sum_l P(\tau_l)},\qquad
    \sigma_\tau = \sqrt{\frac{\sum_l P(\tau_l)\,\tau_l^2}{\sum_l P(\tau_l)} - \bar\tau^{\,2}}.
    $$

    With uncorrelated taps, the frequency correlation is the Fourier transform of the PDP,
    $R_H(\Delta f) = \mathbb E[H(f)H^*(f+\Delta f)] = \sum_l P(\tau_l)\,e^{j2\pi\Delta f\tau_l}$. For an exponential profile
    $P(\tau) \propto e^{-\tau/\sigma_\tau}$:

    $$
    |R_H(\Delta f)| = \frac{1}{\sqrt{1 + (2\pi\,\Delta f\,\sigma_\tau)^2}},
    $$

    which falls to 0.5 at $\Delta f = \sqrt3/(2\pi\sigma_\tau) \approx 0.28/\sigma_\tau$. The rules of thumb
    $B_c \approx 1/(5\sigma_\tau)$ (correlation about 0.5) and $B_c \approx 1/(50\sigma_\tau)$ (correlation 0.9) are used for
    general profiles.

## Further reading

- P. A. Bello, "Characterization of randomly time-variant linear channels," *IEEE Trans. Commun. Syst.*, vol. 11, no. 4, 1963.
- T. S. Rappaport, *Wireless Communications: Principles and Practice*, 2nd ed., Prentice Hall, 2002, ch. 5.
- A. F. Molisch, *Wireless Communications*, 2nd ed., Wiley, 2011, ch. 6.

---

:octicons-arrow-left-24: [Rayleigh and Rician Fading](rayleigh-rician-fading.md) &nbsp;·&nbsp; [Doppler Spread and Coherence Time](doppler-coherence-time.md) :octicons-arrow-right-24:
