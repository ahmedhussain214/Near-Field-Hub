---
title: "Inter-Symbol Interference"
description: "What happens when echoes last longer than a symbol: the equivalent discrete channel, the signal-to-ISI ratio, and why more power does not help."
---

# Inter-Symbol Interference

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - How an echo turns into **inter-symbol interference** (ISI)
    - The **equivalent discrete channel** h_m seen by the sampled symbols
    - Why ISI is an **error floor**: it grows with the signal
    - The three remedies: equalizers, OFDM, and slower symbols

    **Assumes:** [Flat or Selective, Slow or Fast: The Four Fading Regimes](fading-regimes.md), [Pulse Shaping and the Nyquist Criterion](pulse-shaping.md).

---

## 1. One echo, many symbols

[Pulse shaping](pulse-shaping.md) made the pulses cross zero at every other sampling instant, so a clean channel has no
ISI. An echo breaks this: the delayed copy of each pulse is not zero at the neighbours' sampling instants. The receiver
samples once per symbol, and each sample collects the wanted symbol plus pieces of earlier ones.

Seen from the samples, the analogue channel collapses into a short **discrete filter** $h_m$: tap 0 multiplies the wanted
symbol, and tap $m$ multiplies the symbol sent $m$ periods earlier.

<div class="nf-demo" data-demo="c-isi"></div>

Things to try:

- **Defaults** (echo at 1.3 symbols, −6 dB): the echo leaks into taps 1, 2 and 3. Signal-to-ISI ratio 6.3 dB; the QPSK
  clouds are smeared into clusters, one for each combination of neighbouring symbols.
- **Delay 0**: no ISI at all. The echo only changes the complex gain of tap 0: that is the [flat fading](fading-regimes.md) case.
- **Delay exactly 1 symbol, strength −3 dB**: one strong ISI tap, signal-to-ISI 3 dB, and about one symbol in thirteen is wrong.
- **Raise the SNR to 40 dB.** Nothing improves: the interference comes from your own signal and scales with it. ISI sets an
  **error floor**.
- **Echo at −20 dB**: signal-to-ISI 20.6 dB. That is still 10 dB worse than the 30 dB SNR: ISI, not noise, limits this link.

## 2. Three ways out

| Remedy | Idea | Cost |
|---|---|---|
| **Equalizer** | estimate $h_m$ and undo it: a linear filter (zero-forcing or MMSE), a decision-feedback equalizer, or maximum-likelihood sequence detection (Viterbi) | complexity grows with the number of taps; MLSE grows exponentially |
| **OFDM** | send many slow symbols in parallel, each much longer than the echoes, and add a guard interval | prefix overhead, sensitivity to frequency offset |
| **Slower symbols** | make $T_s \gg \sigma_\tau$ | lower data rate |

Single-carrier systems with equalizers (GSM receivers use a Viterbi equalizer) work well when the channel has a few taps. At hundreds
of megahertz the channel has hundreds of taps, and [OFDM](ofdm.md) wins.

??? note "The maths: the discrete-time ISI channel"
    With pulse $p(t)$ (raised cosine here), symbols $s_k$ and a multipath channel $\sum_i a_i\delta(t - \tau_i)$, the sample at
    $t = nT$ is

    $$
    y_n = \sum_k s_k\,\underbrace{\sum_i a_i\,p\big((n-k)T - \tau_i\big)}_{h_{n-k}} + w_n
        = h_0 s_n + \sum_{m\neq 0} h_m s_{n-m} + w_n .
    $$

    With unit-energy symbols, the signal-to-ISI ratio is

    $$
    \mathrm{SIR} = \frac{|h_0|^2}{\sum_{m\neq 0}|h_m|^2},
    $$

    and the effective SINR is $\left(\mathrm{SIR}^{-1} + \mathrm{SNR}^{-1}\right)^{-1}$, which saturates at the SIR however large
    the SNR. A linear equalizer $g$ chooses taps so that $g * h \approx \delta$; zero-forcing inverts $H(f)$ exactly and amplifies
    noise where $|H(f)|$ is small, MMSE balances the two.

## Further reading

- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008, ch. 9.
- G. D. Forney Jr., "Maximum-likelihood sequence estimation of digital sequences in the presence of intersymbol interference," *IEEE Trans. Inf. Theory*, vol. 18, no. 3, 1972.
- S. U. H. Qureshi, "Adaptive equalization," *Proc. IEEE*, vol. 73, no. 9, 1985.

---

:octicons-arrow-left-24: [MIMO Channel Models](mimo-channel-models.md) &nbsp;·&nbsp; [OFDM: Many Slow Carriers Instead of One Fast One](ofdm.md) :octicons-arrow-right-24:
