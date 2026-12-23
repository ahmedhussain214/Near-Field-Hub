---
title: "Direct Sequence: Chips, PN Codes and the Correlator"
description: "Direct-sequence spread spectrum multiplies each bit by a fast pseudo-noise code. m-sequences, Gold codes, auto- and cross-correlation, and how a correlator resolves multipath."
---

# Direct Sequence: Chips, PN Codes and the Correlator

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - How an **LFSR** produces an m-sequence of length 2ⁿ − 1
    - **Autocorrelation**: why a sharp peak with −1/N sidelobes matters
    - **Gold codes**: large families with bounded cross-correlation (GPS C/A)
    - **Multipath**: echoes more than one chip apart become separate peaks (RAKE)

    **Assumes:** [Spread Spectrum: Trading Bandwidth for Robustness](spread-spectrum-basics.md).

---

## 1. Codes from shift registers

A **linear-feedback shift register (LFSR)** of n stages, with feedback taps chosen from a primitive polynomial, cycles through
all 2ⁿ − 1 non-zero states before repeating. Its output is a **maximal-length sequence (m-sequence)**: it looks random (almost
equal numbers of ones and zeros, runs of every length in the right proportions) but is perfectly deterministic and cheap to
generate. Seven stages give 127 chips; ten give 1023.

What a receiver needs from a code is all in its **correlation**:

- **Autocorrelation** against shifted copies of itself should be a single sharp peak, so the receiver locks to the right timing
  and echoes do not masquerade as the signal.
- **Cross-correlation** with other users' codes should be small, so they do not interfere (CDMA).

<div class="nf-demo" data-demo="t-dsss"></div>

Things to try:

- **m-sequence, autocorrelation.** Every off-peak value is exactly −1/N (−42.1 dB for N = 127): the ideal two-valued shape.
- **Random chips, n = 7.** The largest sidelobe is 25/127 (−14.1 dB). Structure beats randomness.
- **m-sequence, cross-correlation.** Two different m-sequences of length 127 can correlate at 21/127 (−15.6 dB).
- **Gold codes, n = 10.** XOR two "preferred" m-sequences with every relative shift and you get 1025 codes whose
  cross-correlation takes only three values, at most 65/1023 (−23.9 dB). GPS C/A codes are exactly this family.
- **Multipath view, echo 3 chips late.** Two separate peaks: the echo is **resolved**. A RAKE receiver puts a "finger" on each
  and adds them, turning multipath from a nuisance into diversity.
- **Echo at 0.5 chips.** The correlation triangles overlap and cannot be separated: to resolve closer echoes you need a faster
  chip rate, i.e. more bandwidth (the same rule as radar range resolution).

## 2. Inside a DSSS receiver

1. **Acquisition:** search over code phase (and Doppler) for the correlation peak, a 2-D search that [GPS](gps-signals.md)
   makes concrete.
2. **Tracking:** a **delay-locked loop** keeps the local code aligned by comparing early and late correlators half a chip
   either side of the peak; a carrier loop tracks phase or frequency.
3. **Despreading and demodulation:** multiply by the aligned code, integrate over a bit, decide.

The correlator output SNR is the chip SNR plus the processing gain: chips buried 10 dB below the noise still give an 11 dB
correlation peak with N = 127.

??? note "The maths: m-sequence correlation and the Gold bound"
    For an m-sequence $c_k\in\{\pm1\}$ of period $N = 2^n-1$ the periodic autocorrelation is
    $$R(k) = \sum_{i=0}^{N-1} c_i c_{i+k} = \begin{cases} N & k \equiv 0 \pmod N \\ -1 & \text{otherwise.}\end{cases}$$
    For a preferred pair of m-sequences $a, b$ the Gold family is $\{a, b, a\oplus T^k b : k = 0..N-1\}$ ($N+2$ codes). Their
    periodic cross-correlations take only the values $\{-1, -t(n), t(n)-2\}$ with
    $$t(n) = 2^{\lfloor (n+2)/2 \rfloor} + 1,$$
    for example 65 for $n = 10$ (the GPS C/A codes). Preferred pairs exist only when $n$ is not a multiple of 4.

## Further reading

- R. Gold, "Optimal binary sequences for spread spectrum multiplexing," *IEEE Trans. Inf. Theory*, vol. 13, no. 4, 1967.
- D. V. Sarwate and M. B. Pursley, "Crosscorrelation properties of pseudorandom and related sequences," *Proc. IEEE*, vol. 68, no. 5, 1980.
- M. K. Simon, J. K. Omura, R. A. Scholtz and B. K. Levitt, *Spread Spectrum Communications Handbook*, revised ed., McGraw-Hill, 1994.

---

:octicons-arrow-left-24: [Spread Spectrum: Trading Bandwidth for Robustness](spread-spectrum-basics.md) &nbsp;·&nbsp; [Frequency Hopping: Moving Away from the Jammer](fhss.md) :octicons-arrow-right-24:
