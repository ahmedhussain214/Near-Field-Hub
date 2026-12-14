---
title: "Doppler Spread and Coherence Time"
description: "Movement makes the channel change over time. Maximum Doppler shift, the Jakes spectrum, the J0 correlation and the coherence time, with a demo."
---

# Doppler Spread and Coherence Time

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **maximum Doppler shift** f_D = v f_c / c
    - Why many paths give the U-shaped **Jakes spectrum**
    - The time correlation **J₀(2πf_Dτ)** and the **coherence time** T_c
    - **Slow** versus **fast** fading, and what it means for pilots

    **Assumes:** [Rayleigh and Rician Fading](rayleigh-rician-fading.md).

---

## 1. One path, one Doppler shift

A receiver moving at speed $v$ towards a path arriving at angle $\theta$ to its direction of motion sees that path's frequency
shifted by

$$
f_D\cos\theta,\qquad f_D = \frac{v\,f_c}{c}.
$$

At 60 km/h and 3.5 GHz, $f_D$ = 195 Hz. Paths from ahead are shifted up, paths from behind down, and paths from the side not
at all.

## 2. Many paths: the Jakes spectrum

With scatterers all around, the arrivals cover every angle, and the received spectrum spreads over $[-f_D, f_D]$. Uniform
angles produce the U-shaped **Jakes** (or Clarke) spectrum, peaked at $\pm f_D$ where $\cos\theta$ changes slowly. In time, the
paths drift in and out of phase, and the [fading pattern](rayleigh-rician-fading.md) you walked through in space now plays out
in time, with a deep fade every half wavelength of travel. The channel's correlation with itself after a lag $\tau$ is
$J_0(2\pi f_D\tau)$.

<div class="nf-demo" data-demo="c-doppler"></div>

Things to try:

- **Defaults** (60 km/h, 3.5 GHz): $f_D$ = 195 Hz and $T_c \approx$ 2.2 ms, more than four 5G slots of 0.5 ms.
- **500 km/h at 28 GHz** (a high-speed train with millimetre waves): $f_D \approx$ 13 kHz and $T_c \approx$ 33 µs, shorter than
  one slot. The channel must be tracked within the slot.
- **Press New paths**: with 32 random angles, the dots follow $J_0$ closely; the theory is an average over angles.

## 3. Coherence time

The **coherence time** $T_c$ is how long the channel stays roughly constant. A common rule is

$$
T_c \approx \frac{0.423}{f_D}.
$$

Definitions differ by the correlation level chosen: $J_0$ falls to 0.5 already at $0.24/f_D$. Coherence time sets two things:

- **Slow or fast fading.** If a symbol (or a whole packet) is much shorter than $T_c$, the channel is constant over it: slow
  fading. If not, it changes within the symbol: fast fading.
- **How often to send pilots.** [Channel estimates](channel-estimation-equalization.md) age; pilots must repeat well within $T_c$.

Delay spread and Doppler spread are mirror images:

| | Spread | Coherence | Selectivity |
|---|---|---|---|
| Delay | delay spread $\sigma_\tau$ | coherence bandwidth $B_c \sim 1/\sigma_\tau$ | in frequency |
| Doppler | Doppler spread $\sim f_D$ | coherence time $T_c \sim 1/f_D$ | in time |

??? note "The maths: Clarke's model"
    With $N$ paths of equal power, angles $\theta_n$ and phases $\phi_n$,

    $$
    h(t) = \frac{1}{\sqrt N}\sum_{n=1}^{N} e^{j(\phi_n + 2\pi f_D\cos\theta_n\,t)}.
    $$

    For $\theta_n$ uniform on $[0, 2\pi)$ the autocorrelation is

    $$
    R_h(\tau) = \mathbb E[h(t)h^*(t+\tau)] = \frac{1}{2\pi}\int_0^{2\pi} e^{-j2\pi f_D\cos\theta\,\tau}\,d\theta = J_0(2\pi f_D\tau),
    $$

    and its Fourier transform is the Jakes spectrum

    $$
    S(f) = \frac{1}{\pi f_D\sqrt{1 - (f/f_D)^2}},\qquad |f| < f_D.
    $$

    $J_0$ has its first zero at $\tau = 2.405/(2\pi f_D) \approx 0.38/f_D$: after that lag the two samples are uncorrelated.

## Further reading

- R. H. Clarke, "A statistical theory of mobile-radio reception," *Bell Syst. Tech. J.*, vol. 47, 1968.
- W. C. Jakes, *Microwave Mobile Communications*, Wiley, 1974.
- T. S. Rappaport, *Wireless Communications: Principles and Practice*, 2nd ed., Prentice Hall, 2002, ch. 5.

---

:octicons-arrow-left-24: [Delay Spread and Coherence Bandwidth](delay-spread-coherence-bandwidth.md) &nbsp;·&nbsp; [Flat or Selective, Slow or Fast: The Four Fading Regimes](fading-regimes.md) :octicons-arrow-right-24:
