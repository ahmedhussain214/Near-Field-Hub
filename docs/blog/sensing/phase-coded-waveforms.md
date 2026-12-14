---
title: "Phase-Coded Waveforms"
description: "Pulse compression with phase codes: Barker, Frank and P4 codes, peak sidelobe levels, Doppler sensitivity, and mismatched filters that trade a fraction of a decibel for much lower sidelobes. Interactive demo."
---

# Phase-Coded Waveforms

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - A pulse made of **chips**, each with its own phase
    - **Barker** and **polyphase** codes, and their peak sidelobe levels
    - What **Doppler** does to binary and polyphase codes
    - **Mismatched filters**: lower sidelobes for a small SNR loss

    **Assumes:** [The Ambiguity Function](ambiguity-function.md).

---

## 1. Chips instead of a sweep

A phase-coded pulse is cut into $N$ **chips** of duration $\tau_c$, each transmitted with its own phase. The bandwidth is about
$1/\tau_c$, so after the matched filter the pulse compresses to one chip: range resolution $c\tau_c/2$ and compression ratio $N$,
just as a chirp of the same bandwidth. The difference is in the **sidelobes**, the small responses on either side of the peak,
which depend entirely on the choice of phases.

- **Barker codes** are binary (0° or 180°) with the best possible sidelobes: every sidelobe has magnitude 1 against a peak of $N$.
  The longest known has 13 chips: −22.3 dB.
- **Polyphase codes** (Frank, P4) use many phase values, sampled from a chirp's quadratic phase. They exist for any length, and
  their sidelobes fall as the code gets longer.
- **Random binary codes** are easy to generate in any length but have high sidelobes for a single pulse.

<div class="nf-demo" data-demo="phase-codes"></div>

Things to try:

- **Barker 13, matched filter.** Peak sidelobe −22.3 dB. A target 25 dB weaker, 9 chips away, is **hidden** under the sidelobes of the strong one.
- **Mismatched filter.** A least-squares filter three times longer than the code pushes the sidelobes to −38.5 dB for only 0.2 dB of SNR loss: the weak target appears.
- **Doppler 0.3 cycles.** The Barker sidelobes rise to −8.8 dB, with either filter: binary codes are designed for zero Doppler.
- **Frank 64.** −27.8 dB sidelobes at zero Doppler. With Doppler the peak survives, but it moves and a second peak grows next to it (−7.2 dB at 0.3 cycles): like the chirp it approximates, the code turns Doppler into a range error.
- **Random binary 64.** Peak sidelobe only −10 dB: random codes need many pulses or long codes to average their sidelobes down.

## 2. Where phase codes are used

| Code | Length | Peak sidelobe | Doppler tolerance |
|---|---|---|---|
| Barker | 2–13 | $1/N$ (−22.3 dB for 13) | poor |
| Frank, P4 | any ($N = M^2$ for Frank) | falls as $N$ grows: −28 dB for Frank 64, −24 dB for P4 64 | good, with range–Doppler coupling |
| Random binary | any | high for one pulse (−10 dB at 64 chips) | poor |

Phase codes are natural for **digital** transmitters: the phase of each chip is just a number. That makes them the basis of
**phase-modulated continuous-wave (PMCW)** radars, of the code-division MIMO schemes in
[Separating the Transmitters](mimo-waveform-separation.md), and of radars that must not interfere with each other, since
different codes look like noise to each other's matched filters.

??? note "The maths: autocorrelation, codes and the mismatched filter"
    A code $s_n = e^{j\phi_n}$, $n = 0,\dots,N-1$, has aperiodic autocorrelation
    $r_k = \sum_n s_{n+k}\, s_n^*$, with $r_0 = N$. The **peak sidelobe level** is $\max_{k\ne 0}|r_k|/N$; Barker codes reach
    $|r_k| \le 1$.

    **Frank code** ($N = M^2$): $\phi_{iM + j} = 2\pi\, ij/M$. **P4 code**: $\phi_n = \pi n^2/N - \pi n$.

    **Doppler.** An echo with $\nu$ cycles across the pulse is $s_n e^{j2\pi \nu n/N}$. For $\nu = 0.5$ the matched-filter peak
    has already lost $|\mathrm{sinc}(0.5)|^2$, i.e. 3.9 dB, for any code; what differs is what happens to the sidelobes.

    **Mismatched filter.** Choose a filter $h$ of length $L > N$ so that the output $Ch$ ($C$ is the convolution matrix of the
    code) is as close as possible to a single spike $d$: $h = (C^H C)^{-1} C^H d$. The SNR loss is
    $|h^H s|^2 / (\|h\|^2\|s\|^2) \le 1$, typically 0.1–0.5 dB for $L = 3N$.

## Further reading

- R. H. Barker, "Group synchronizing of binary digital systems," in *Communication Theory*, Butterworths, 1953.
- R. L. Frank, "Polyphase codes with good nonperiodic correlation properties," *IEEE Trans. Inf. Theory*, vol. 9, no. 1, 1963.
- F. F. Kretschmer and B. L. Lewis, "Doppler properties of polyphase coded pulse compression waveforms," *IEEE Trans. Aerosp. Electron. Syst.*, vol. 19, no. 4, 1983.
- N. Levanon and E. Mozeson, *Radar Signals*, Wiley, 2004, ch. 6–7.

---

:octicons-arrow-left-24: [The Ambiguity Function](ambiguity-function.md) &nbsp;·&nbsp; [OFDM Radar](ofdm-radar.md) :octicons-arrow-right-24:
