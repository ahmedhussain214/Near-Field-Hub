---
title: "Automatic Modulation Classification"
description: "Given an unknown signal, which modulation is it? Likelihood-based, feature-based (cumulants, cyclostationarity) and learning-based classifiers, with an interactive cumulant classifier."
---

# Automatic Modulation Classification

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - The problem: identify BPSK, QPSK, 8-PSK or QAM **without knowing the transmitter**
    - Three families: **likelihood**, **features**, **deep learning**
    - **Fourth-order cumulants** C40 and C42: a constellation's fingerprint that Gaussian noise does not have
    - What breaks classifiers: **low SNR, few symbols, frequency offset, unknown noise power**

    **Assumes:** [Symbol Mapping](../communication/symbol-mapping.md).

---

## 1. The problem

**Automatic modulation classification (AMC)** decides which modulation an intercepted signal uses, usually after estimating its
bandwidth, symbol rate and carrier, but without knowing its data, phase, timing or SNR exactly. It is the step between detecting
a signal and demodulating it: in electronic support and spectrum monitoring, in cognitive and adaptive radios that must recognise
what is on the air, and in receivers that follow a transmitter's adaptive modulation without signalling.

| Family | Idea | Strengths and weaknesses |
|---|---|---|
| **Likelihood-based** (ALRT, GLRT, HLRT) | compute the likelihood of the samples under each hypothesis, averaging or maximising over unknowns | optimal when the model is right; heavy computation, sensitive to model mismatch |
| **Feature-based** | compute statistics that differ between modulations: higher-order cumulants, cyclostationary features, spectral and instantaneous-amplitude features | simple and robust; sub-optimal |
| **Learning-based** | train a classifier (SVM, CNN, transformer) on features or directly on raw I/Q samples | excellent on the conditions seen in training; needs data and care about generalisation |

## 2. Cumulants: a constellation's fingerprint

Higher-order **cumulants** measure how a distribution departs from a Gaussian one. Gaussian noise has all cumulants above order
two equal to zero; constellations do not. Normalised by the power C21², the fourth-order cumulants give a 2-D fingerprint:

| Modulation | C42 / C21² | \|C40\| / C21² |
|---|---|---|
| BPSK | −2 | 2 |
| QPSK | −1 | 1 |
| 8-PSK | −1 | 0 |
| 16-QAM | −0.68 | 0.68 |
| 64-QAM | −0.62 | 0.62 |
| Gaussian noise | 0 | 0 |

<div class="nf-demo" data-demo="t-amc"></div>

Things to try:

- **QPSK, 10 dB, 1024 symbols.** About 97 % average accuracy over the five classes.
- **Residual frequency offset of 5 × 10⁻³ cycles per symbol.** The constellation spins during the observation, C40 averages to
  zero and QPSK is called 8-PSK: accuracy collapses to about 20 %. Cumulant classifiers need carrier-frequency recovery first.
- **Raw normalisation at 3 dB.** Without subtracting the noise power, C21 is inflated and all features slide towards the origin
  (the Gaussian point): about 32 %.
- **16-QAM at 20 dB with 4096 symbols.** 16- and 64-QAM separate cleanly; at 128 symbols they blur together. Distinguishing
  high-order QAMs needs many symbols or sixth-order cumulants.
- **QPSK at 0 dB.** About 65 %: the estimates scatter widely.

## 3. Beyond cumulants

- **Cyclostationary features:** digitally modulated signals are periodic in their statistics (at the symbol rate and its
  harmonics, and for some at twice the carrier); the spectral correlation function reveals them even well below the noise.
- **Deep learning** on raw I/Q samples (convolutional and transformer networks, trained on datasets such as RadioML) reaches high
  accuracy across many modulations, but must be trained on realistic impairments: frequency offset, timing error, fading and
  interference.
- **Real-world AMC** classifies the whole waveform (burst structure, hopping, preambles), not just the constellation, and
  operational systems combine several features with confidence measures.

??? note "The maths: sample cumulants"
    For zero-mean samples $y_n$, with moments $M_{pq} = \mathrm{E}[y^{p-q}(y^*)^q]$:
    $$C_{20} = M_{20},\quad C_{21} = M_{21},\quad C_{40} = M_{40} - 3M_{20}^2,\quad C_{42} = M_{42} - |M_{20}|^2 - 2M_{21}^2.$$
    For independent signal and noise, cumulants add, and those of complex Gaussian noise vanish above order two, so
    $C_{4q}(y) = C_{4q}(s)$ while $C_{21}(y) = C_{21}(s) + \sigma^2$. Dividing by $(C_{21}-\sigma^2)^2$ gives unbiased normalised
    features; the estimation variance falls as $1/N$. A carrier offset $\Delta f$ multiplies $C_{40}$ by $e^{j4\cdot2\pi\Delta f n}$,
    which averages $\hat C_{40}$ towards zero over $N$ symbols when $4\Delta f N \gtrsim 1$.

## Further reading

- A. Swami and B. M. Sadler, "Hierarchical digital modulation classification using cumulants," *IEEE Trans. Commun.*, vol. 48, no. 3, 2000.
- O. A. Dobre, A. Abdi, Y. Bar-Ness and W. Su, "Survey of automatic modulation classification techniques: classical approaches and new trends," *IET Commun.*, vol. 1, no. 2, 2007.
- T. J. O'Shea, T. Roy and T. C. Clancy, "Over-the-air deep learning based radio signal classification," *IEEE J. Sel. Topics Signal Process.*, vol. 12, no. 1, 2018.
- W. A. Gardner, "Signal interception: a unifying theoretical framework for feature detection," *IEEE Trans. Commun.*, vol. 36, no. 8, 1988.

---

:octicons-arrow-left-24: [Link 16: TDMA, CCSK and 77 000 Hops per Second](link-16.md) &nbsp;·&nbsp; [How an Aircraft Tactical Data Link Network Is Designed](tactical-data-links.md) :octicons-arrow-right-24:
