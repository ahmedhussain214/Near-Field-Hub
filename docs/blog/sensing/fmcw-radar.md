---
title: "FMCW Radar"
description: "The radar in cars, phones and sensors: chirps, beat frequency, range FFT, range resolution c/2B, and velocity from chirp to chirp. Interactive demo at 77 GHz."
---

# FMCW Radar

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Range from a **beat frequency** instead of a delay
    - Range resolution $c/2B$, maximum range and the **ADC rate**
    - Velocity from the **phase from chirp to chirp**, and why millimetre-wave FMCW senses breathing

    **Assumes:** [Angle Estimation with Arrays](angle-estimation.md).

---

## 1. Measuring delay as a frequency

A frequency-modulated continuous-wave (FMCW) radar transmits a **chirp** whose frequency rises linearly with slope
$S = B/T_c$. The echo is the same chirp delayed by $\tau = 2R/c$. Mixing the echo with the transmitted chirp gives their
**frequency difference**, which is constant over the chirp:

$$
f_b = S\,\tau = \frac{2SR}{c}.
$$

A nanosecond delay that would be hard to time becomes a tone of a few megahertz that a cheap ADC can sample, and an FFT of
each chirp's beat signal is directly the **range profile**.

<div class="nf-demo" data-demo="fmcw"></div>

Things to try:

- **Bandwidth.** The range resolution is $c/2B$: 4 GHz gives 3.75 cm. Two targets 30 cm apart need at least 1 GHz (and about 2 GHz with a window).
- **Chirp duration.** A slower chirp lowers the beat frequency, so the same ADC reaches further: $R_\text{max} = f_s c/(2S)$.
- **Phase.** The range FFT peak also has a phase, $4\pi R/\lambda$. At 77 GHz a 2 mm movement is a full turn: this is how FMCW radars measure vibration and [breathing](vital-signs.md).

## 2. The FMCW data cube

A frame of $N_c$ chirps gives a cube like any pulsed radar's ([data cube](../imaging/radar-data-cube.md)):
**fast time** within a chirp (range FFT), **slow time** across chirps (Doppler FFT, $v_\text{max} = \lambda/4T_c$,
resolution $\lambda/2N_cT_c$), and **channels** (angle FFT). Automotive radars at 76–81 GHz, in-cabin sensors at 60 GHz
and gesture sensors all work this way.

| | Pulsed radar | FMCW radar |
|---|---|---|
| Range measured by | delay of a compressed pulse | beat frequency |
| ADC rate | ≥ signal bandwidth (MHz to GHz) | ≥ maximum beat frequency (MHz) |
| Transmit and receive | time-shared | simultaneous: needs isolation |
| Typical use | long range, high power | short range, low cost, fine resolution |

??? note "The maths: beat signal and Doppler"
    Transmit $s(t) = e^{j2\pi(f_0 t + S t^2/2)}$. The echo $s(t - \tau)$ mixed with $s^*(t)$ gives

    $$
    b(t) = e^{j2\pi (S\tau\, t + f_0\tau - S\tau^2/2)} \approx e^{j2\pi f_b t}\, e^{j4\pi R/\lambda}.
    $$

    For a moving target, $R$ changes by $vT_c$ from chirp to chirp, so the phase of the range peak advances by
    $4\pi v T_c/\lambda$: an FFT across chirps gives velocity. Motion within a chirp also shifts $f_b$ slightly
    (range–Doppler coupling), which is small for fast chirps.

## Further reading

- A. G. Stove, "Linear FMCW radar techniques," *IEE Proc. F*, vol. 139, no. 5, 1992.
- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014.

---

:octicons-arrow-left-24: [Angle Estimation with Arrays](angle-estimation.md) &nbsp;·&nbsp; [Space–Time Adaptive Processing (STAP)](stap.md) :octicons-arrow-right-24:
