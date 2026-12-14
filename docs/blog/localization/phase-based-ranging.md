---
title: "Phase-Based Ranging"
description: "Measuring distance from carrier phase at several frequencies: slope, ambiguity and resolution, as in Bluetooth Channel Sounding. Interactive demo."
---

# Phase-Based Ranging

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 4 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - Distance from the **slope of phase versus frequency**
    - The **ambiguity** $c/(2\Delta f)$ and the **resolution** $c/(2K\Delta f)$
    - Where it is used: Bluetooth Channel Sounding, RFID, multi-carrier ranging

---

## 1. One tone is not enough, two are

A single carrier's phase tells you the distance only modulo a wavelength (12.5 cm at 2.4 GHz). But the phase changes with
frequency at a rate set by the distance. For a round trip,

$$
\phi(f) = -2\pi f\,\frac{2d}{c} \pmod{2\pi}
\quad\Rightarrow\quad
d = \frac{c}{4\pi}\,\frac{\Delta\phi}{\Delta f} .
$$

Two tones $\Delta f$ apart give the distance, but only up to $c/(2\Delta f)$: 150 m for 1 MHz. Using **many** tones and an
inverse FFT turns the phases into a range profile whose peak is the distance. The tones together act as a wideband signal
of total span $K\Delta f$, so the resolution is $c/(2K\Delta f)$, even though each tone is narrowband.

<div class="nf-demo" data-demo="pbr"></div>

Things to try:

- **Two tones.** The profile is a broad hump: you get the distance, but not precisely, and phase noise moves it a lot.
- **Beyond the ambiguity.** Set the distance above c/(2Δf): the estimate wraps around to a short distance. Smaller Δf fixes that, at the cost of fewer tones per MHz.
- **80 tones at 1 MHz.** The 80 MHz Bluetooth band in effect: a sharp peak and sub-metre precision.

??? note "The maths: why the inverse FFT works"
    The measured tones are $y_k = e^{-j2\pi(f_0 + k\Delta f)\,2d/c} + n_k$. Correlating with a candidate distance $r$,

    $$
    P(r) = \Big|\sum_k w_k\,y_k\,e^{+j2\pi(f_0 + k\Delta f)\,2r/c}\Big| ,
    $$

    is a (windowed) inverse DFT. It peaks at $r = d$ and repeats every $c/(2\Delta f)$. The same structure underlies OFDM
    ranging in Wi-Fi and 5G, where the subcarriers play the role of the tones.

## 2. In practice

**Bluetooth Channel Sounding** (Bluetooth Core 6.0, 2024) combines phase-based ranging across up to 72 channels with round-trip
timing. The two devices exchange tones in both directions so that their unknown local-oscillator phases cancel. The two
measurements complement each other: round-trip timing resolves the ambiguity, and the phase gives precision. Multipath
appears as extra peaks in the range profile, exactly as in time-of-flight ranging.

## Further reading

- Bluetooth SIG, *Bluetooth Core Specification* v6.0, Channel Sounding, 2024.
