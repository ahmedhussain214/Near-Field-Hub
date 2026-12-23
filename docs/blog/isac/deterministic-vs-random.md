---
title: "Deterministic Versus Random Waveforms"
description: "A radar wants a known, repeatable waveform; communication wants random symbols. What random data do to an OFDM radar: sidelobe floors, noise enhancement, and why kurtosis decides."
---

# Deterministic Versus Random Waveforms

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - Radar's ideal waveform carries **zero bits**; comm's ideal waveform is **maximally random**
    - Random data in an OFDM radar: a **sidelobe floor** (matched filter) or **noise enhancement** (reciprocal filter)
    - The number that decides: the constellation's **kurtosis**
    - The **deterministic–random trade-off** of ISAC

    **Assumes:** [Time Scales: Communication Versus Radar](isac-time-scales.md), [The Ambiguity Function](../sensing/ambiguity-function.md).

---

## 1. Opposite wishes

A radar designer wants a waveform that is **known in advance and the same every time**: its autocorrelation can then be shaped
(a sharp peak, low sidelobes) and averaged over many repetitions. Such a waveform carries no information. A communication
designer wants the opposite: symbols that are **as random as possible**, because entropy is what carries bits, and Gaussian-like
symbols achieve capacity.

ISAC puts both demands on one signal. The radar still knows the data, because the transmitter sent it, so the randomness does
not hide the targets. But it changes **how well** the radar can see them.

## 2. What random data do to an OFDM radar

On subcarrier k the radar receives $Y_k = X_k H_k + W_k$, where $H_k$ holds the targets. Two receivers:

- **Matched filter** $Z_k = Y_k X_k^*$: maximises SNR but leaves $|X_k|^2 H_k$. If $|X_k|^2$ varies from subcarrier to
  subcarrier, each target's peak is surrounded by a random **sidelobe floor** about $(\kappa - 1)/N$ below it.
- **Reciprocal filter** $Z_k = Y_k/X_k$: removes the data exactly, but divides the noise by small symbols: on average the noise
  grows by $\mathbb E[1/|X|^2]$.

Both penalties vanish for constant-modulus symbols (PSK, Zadoff–Chu), where $|X_k| = 1$.

<div class="nf-demo" data-demo="i-detrand"></div>

Things to try (256 subcarriers, targets at 0, −25 and −40 dB, 30 dB echo SNR):

- **16-QAM, matched filter.** A floor at −29 dB buries the −40 dB target, as (1.32 − 1)/256 predicts.
- **Same, reciprocal filter.** The floor vanishes and the weak target appears; the noise is 2.8 dB higher than it would be.
- **QPSK.** Constant modulus: no floor and no noise penalty, and still 2 bits per subcarrier.
- **Gaussian symbols.** The best for communication, the worst for sensing: a −24 dB floor with the matched filter and a noise
  blow-up with the reciprocal filter.
- **Integrate 64 symbols.** The matched-filter floor falls by 18 dB: randomness averages out, at the cost of time.

| Symbols | Bits/subcarrier | Kurtosis κ | MF floor (N = 256) | RF noise penalty |
|---|---|---|---|---|
| Zadoff–Chu | 0 | 1 | none | 0 dB |
| QPSK | 2 | 1 | none | 0 dB |
| 16-QAM | 4 | 1.32 | −29 dB | 2.8 dB |
| 64-QAM | 6 | 1.38 | −28 dB | 4.3 dB |
| Gaussian | ∞ (ideal) | 2 | −24 dB | unbounded |

## 3. The deterministic–random trade-off

Xiong et al. showed that this is fundamental, not an artefact of a particular receiver: sensing performance depends on the
**fourth moment** of the input, communication on its **entropy**. Pushing the input towards Gaussian maximises the rate and the
sensing error together; pushing it towards constant modulus helps sensing and costs rate. Practical ISAC lives in between:
PSK or low-order QAM on sensing-critical resources, high-order QAM elsewhere, or constellation shaping that keeps the kurtosis
low.

??? note "The maths: where the floor comes from"
    With the matched filter and unit-power symbols, the delay profile is
    $z[n] = \frac1N\sum_k |X_k|^2H_ke^{j2\pi kn/N}$. Write $|X_k|^2 = 1 + \epsilon_k$ with $\mathbb E\epsilon_k = 0$,
    $\mathbb E\epsilon_k^2 = \kappa - 1$. The "1" gives the ideal response; the $\epsilon_k$ term is a random sequence whose
    transform spreads $(\kappa-1)/N$ of each target's power uniformly over all N bins. Averaging M independent symbols divides it
    by M. With the reciprocal filter the noise becomes $W_k/X_k$, of variance $\sigma^2\,\mathbb E[1/|X_k|^2]$.

**Related:** [Pulse Compression and the Matched Filter](../sensing/pulse-compression.md) · [Phase-Coded Waveforms](../sensing/phase-coded-waveforms.md)

## Further reading

- Y. Xiong, F. Liu, Y. Cui, W. Yuan, T. X. Han and G. Caire, "On the fundamental tradeoff of integrated sensing and communications under Gaussian channels," *IEEE Trans. Inf. Theory*, vol. 69, no. 9, 2023.
- C. Sturm and W. Wiesbeck, "Waveform design and signal processing aspects for fusion of wireless communications and radar sensing," *Proc. IEEE*, vol. 99, no. 7, 2011.
- A. Liu et al., "A survey on fundamental limits of integrated sensing and communication," *IEEE Commun. Surveys Tuts.*, vol. 24, no. 2, 2022.

---

:octicons-arrow-left-24: [Monostatic, Bistatic and Networked ISAC](isac-architectures.md) &nbsp;·&nbsp; [Known Channel or Known Data: Two Water-Fillings](known-vs-unknown.md) :octicons-arrow-right-24:
