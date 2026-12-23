---
title: "Frequency Hopping: Moving Away from the Jammer"
description: "Frequency hopping keeps a narrowband signal but moves its carrier pseudo-randomly over many channels. Partial-band jamming, why it hurts uncoded links, and why coding across hops fixes it."
---

# Frequency Hopping: Moving Away from the Jammer

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - **Slow** versus **fast** hopping, and hop rates of real systems
    - The **partial-band jammer**: concentrating power on a fraction ρ of the band
    - Why the uncoded error rate falls only as **1/(Eb/NJ)**
    - **Coding and interleaving across hops** restore exponential behaviour

    **Assumes:** [Spread Spectrum: Trading Bandwidth for Robustness](spread-spectrum-basics.md).

---

## 1. Hopping

A frequency hopper transmits an ordinary narrowband signal, but every hop (a few milliseconds to a few microseconds) its
synthesiser jumps to another channel chosen by a pseudo-random pattern shared with the receiver. The processing gain is the
**number of channels**: a jammer that does not know the pattern must spread its power over all of them.

| System | Band | Channels | Hop rate |
|---|---|---|---|
| SINCGARS (VHF combat net radio) | 30 to 88 MHz | up to 2320 of 25 kHz | about 100 hops/s |
| Bluetooth Classic | 2.4 GHz ISM | 79 of 1 MHz | 1600 hops/s |
| Link 16 | 969 to 1206 MHz | 51 of 3 MHz | one hop per 13 µs pulse, about 77 000 hops/s |

**Slow hopping** sends several symbols per hop; **fast hopping** sends one symbol over several hops (or one pulse per hop as in
Link 16). Fast hopping is harder to follow-and-jam: a jammer that detects the frequency and retunes is always too late.

## 2. The partial-band jammer

A jammer with total power J can spread it over the whole hop band (density NJ) or **concentrate** it on a fraction ρ of the
channels (density NJ/ρ there, nothing elsewhere). Hops that land in the jammed part are hit hard; the rest are clean. Which ρ
hurts most?

<div class="nf-demo" data-demo="t-fhss"></div>

Things to try (non-coherent binary FSK, Eb/N0 = 18 dB):

- **Eb/NJ = 15 dB, broadband jamming (ρ = 100 %).** BER 1.3 × 10⁻⁵: the jammer is weak when diluted.
- **The jammer's best choice, ρ ≈ 7 %.** BER 1.2 × 10⁻²: about a thousand times worse, because 7 % of the hops are now
  destroyed. The worst-case error rate is about e⁻¹/(Eb/NJ): it falls only **inversely** with jammer margin instead of
  exponentially.
- **Code across 7 hops, correcting 2.** The worst case drops to 2.5 × 10⁻⁵, back near the broadband value. Repetition over 3
  hops gives 4.3 × 10⁻⁴.
- **Eb/NJ = 25 dB.** The uncoded worst case is still 1.1 × 10⁻³, with the jammer concentrated on about 1 % of the band.

The lesson is general: hopping turns jamming (and fading) into **erasures on a few hops**. A code with interleaving that
spreads each codeword over many hops repairs them. Every practical hopper codes across hops; Link 16 uses Reed-Solomon codes
over its pulses.

??? note "The maths: worst-case partial-band jamming"
    For non-coherent BFSK, $P_b(\gamma) = \tfrac12 e^{-\gamma/2}$. With fraction $\rho$ jammed and $N_0 \ll N_J/\rho$,
    $$P_b(\rho) \approx \rho \cdot \tfrac12 \exp\!\Big(-\frac{\rho E_b}{2N_J}\Big).$$
    Maximising over $\rho$ gives $\rho^\star = 2/(E_b/N_J)$ (when this is below 1) and
    $$P_b^\star = \frac{e^{-1}}{E_b/N_J},$$
    an inverse-linear law. With a code over $n$ hops that corrects $t$ errors, the block error rate behaves like
    $\binom{n}{t+1}p^{t+1}$, restoring a steep fall with $E_b/N_J$.

## Further reading

- M. K. Simon, J. K. Omura, R. A. Scholtz and B. K. Levitt, *Spread Spectrum Communications Handbook*, revised ed., McGraw-Hill, 1994.
- D. Torrieri, *Principles of Spread-Spectrum Communication Systems*, 4th ed., Springer, 2018.
- R. L. Pickholtz, D. L. Schilling and L. B. Milstein, "Theory of spread-spectrum communications: a tutorial," *IEEE Trans. Commun.*, vol. 30, no. 5, 1982.

---

:octicons-arrow-left-24: [Direct Sequence: Chips, PN Codes and the Correlator](dsss.md) &nbsp;·&nbsp; [GPS Signals: Spread Spectrum Below the Noise](gps-signals.md) :octicons-arrow-right-24:
