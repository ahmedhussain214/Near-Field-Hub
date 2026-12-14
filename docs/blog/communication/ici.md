---
title: "Inter-Carrier Interference"
description: "Why OFDM subcarriers stop being orthogonal when the receiver is off in frequency or the channel moves: sinc sidelobes, the sinc² rule, and its SIR."
---

# Inter-Carrier Interference

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why OFDM subcarriers are **orthogonal**: sinc spectra with shared zeros
    - How a **frequency offset** ε breaks it: inter-carrier interference (ICI)
    - The useful power **sinc²(ε)** and the signal-to-ICI ratio
    - Where ε comes from: oscillator mismatch and Doppler

    **Assumes:** [OFDM: Many Slow Carriers Instead of One Fast One](ofdm.md).

---

## 1. Orthogonal, but only on the grid

An OFDM symbol is a rectangular burst of each subcarrier, so each subcarrier's spectrum is a sinc. The spacing $\Delta f = 1/T$
is chosen so that every sinc crosses zero at the centre of every other subcarrier. The receiver's FFT samples the spectrum at
exactly those centres, so each sample sees one subcarrier and nothing else.

Shift all subcarriers by a fraction $\varepsilon$ of the spacing, and the FFT samples land off the zeros. Each sample now picks
up a little of every neighbour: **inter-carrier interference** (ICI), plus a loss of the wanted subcarrier's own power.

<div class="nf-demo" data-demo="c-ici"></div>

Things to try:

- **ε = 0.10**: the own subcarrier keeps 96.8 % of its power, and the signal-to-ICI ratio is 14.7 dB, measured and theory
  agreeing. The 16-QAM clouds are wide; a few points are already wrong.
- **ε = 0.03**: 25.3 dB, comfortable for 16-QAM.
- **ε = 0.30**: 4.5 dB, useless. Press *Sweep ε* to watch the sidelobes slide through the sampling points.

## 2. Where ε comes from

- **Carrier frequency offset.** An oscillator error of 1 ppm is 3.5 kHz at 3.5 GHz, more than 10 % of a 30 kHz spacing. The receiver estimates and removes it ([Synchronization](synchronization.md)); what is left must be a few percent.
- **Doppler.** A single path gives a shift that synchronization also removes. Many paths from different directions give
  different shifts ([Doppler spread](doppler-coherence-time.md)), which no single correction can undo. ICI from Doppler spread
  scales with $f_D/\Delta f$.

This is the other side of the subcarrier choice: narrow subcarriers fight delay spread, wide subcarriers fight Doppler. 5G NR
offers wider spacings (60, 120 kHz and more) for high carrier frequencies, where Doppler and phase noise are larger.

??? note "The maths: ICI from a frequency offset"
    With a normalised offset $\varepsilon$, the received samples are multiplied by $e^{j2\pi\varepsilon n/N}$, and after the FFT

    $$
    Y[k] = X[k]\,S(\varepsilon) + \sum_{l\neq k} X[l]\,S(l - k + \varepsilon) + W[k],\qquad
    S(x) = \frac{\sin(\pi x)}{N\sin(\pi x/N)}\,e^{j\pi x(N-1)/N}.
    $$

    The common factor $S(\varepsilon)$ rotates all subcarriers by the same phase (removed with pilots) and attenuates them by
    $|S(\varepsilon)|^2 \approx \mathrm{sinc}^2(\varepsilon)$. Since the total power is conserved, the ICI power is
    $1 - \mathrm{sinc}^2(\varepsilon) \approx (\pi\varepsilon)^2/3$ for small $\varepsilon$, so

    $$
    \mathrm{SIR}_{\text{ICI}} \approx \frac{\mathrm{sinc}^2(\varepsilon)}{1-\mathrm{sinc}^2(\varepsilon)} \approx \frac{3}{(\pi\varepsilon)^2}.
    $$

## Further reading

- P. H. Moose, "A technique for orthogonal frequency division multiplexing frequency offset correction," *IEEE Trans. Commun.*, vol. 42, no. 10, 1994.
- T. Pollet, M. Van Bladel and M. Moeneclaey, "BER sensitivity of OFDM systems to carrier frequency offset and Wiener phase noise," *IEEE Trans. Commun.*, vol. 43, no. 2/3/4, 1995.
- Y. Li and L. J. Cimini, "Bounds on the interchannel interference of OFDM in time-varying impairments," *IEEE Trans. Commun.*, vol. 49, no. 3, 2001.

---

:octicons-arrow-left-24: [OFDM: Many Slow Carriers Instead of One Fast One](ofdm.md) &nbsp;·&nbsp; [Diversity: Beating Fades with Independent Copies](diversity.md) :octicons-arrow-right-24:
