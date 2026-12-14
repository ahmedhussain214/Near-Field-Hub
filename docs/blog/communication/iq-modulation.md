---
title: "I/Q Modulation: From Baseband to the Carrier"
description: "How a complex baseband signal I + jQ rides on one real carrier, what up- and down-conversion do to the spectrum, and why a receiver phase error rotates the constellation. Interactive demo."
---

# I/Q Modulation: From Baseband to the Carrier

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Two real waveforms, **I and Q**, as one complex baseband signal
    - **Up-conversion**: cosine and sine of the same carrier
    - The spectrum moves to **±f꜀**; the baseband shape is kept
    - **Down-conversion**, and what a phase error does

    **Assumes:** [Pulse Shaping and the Nyquist Criterion](pulse-shaping.md).

---

## 1. One carrier, two signals

The symbols are complex, but an antenna radiates one real voltage. The transmitter multiplies the I waveform by
$\cos 2\pi f_c t$ and the Q waveform by $-\sin 2\pi f_c t$ and adds them. Because cosine and sine of the same frequency are
**orthogonal**, the receiver can separate them again by multiplying with its own cosine and sine and low-pass filtering.
Mathematically, this is just taking the real part of $(I + jQ)\,e^{j2\pi f_c t}$.

The receiver's oscillator must match the transmitter's in frequency and phase. A phase error $\phi$ multiplies the recovered
signal by $e^{-j\phi}$: the whole constellation **rotates**.

<div class="nf-demo" data-demo="c-iq"></div>

Things to try:

- **Compare the panels.** The passband signal oscillates at the carrier, and its envelope follows $|I + jQ|$.
- **The spectra.** Up-conversion copies the baseband spectrum to $+f_c$ and $-f_c$; changing the carrier moves the copies but not their shape.
- **LO phase error.** At 30° the decisions are still right; past 45° every QPSK point lands in a neighbour's quadrant. [Synchronization](synchronization.md) shows how the receiver measures and removes this rotation.

## 2. Why baseband

Everything from the mapper to the detector is designed and simulated at **baseband**, with complex numbers, because the carrier
only translates the spectrum. The same baseband model holds at 2 GHz or 140 GHz; what changes with the carrier is the
propagation (path loss, Doppler) and, for large arrays, the near field.

??? note "The maths: up- and down-conversion"
    With $x(t) = x_I(t) + j x_Q(t)$,

    $$
    x_{\text{RF}}(t) = \sqrt2\,\mathrm{Re}\{x(t)e^{j2\pi f_c t}\} = \sqrt2\,[x_I\cos 2\pi f_ct - x_Q\sin 2\pi f_ct],
    $$

    with spectrum $X_{\text{RF}}(f) = \tfrac{1}{\sqrt2}[X(f - f_c) + X^*(-f - f_c)]$.
    The receiver forms $\sqrt2\,x_{\text{RF}}(t)\,e^{-j(2\pi f_ct + \phi)}$ and low-pass filters it, which gives
    $x(t)\,e^{-j\phi}$: the double-frequency term is removed by the filter, and the phase error remains as a rotation.

## Further reading

- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008, ch. 2.
- R. G. Lyons, *Understanding Digital Signal Processing*, 3rd ed., Prentice Hall, 2010, ch. 8 (quadrature signals).

---

:octicons-arrow-left-24: [Pulse Shaping and the Nyquist Criterion](pulse-shaping.md) &nbsp;·&nbsp; [Noise, SNR and Eb/N0](noise-and-snr.md) :octicons-arrow-right-24:
