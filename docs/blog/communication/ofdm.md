---
title: "OFDM: Many Slow Carriers Instead of One Fast One"
description: "How OFDM turns a frequency-selective channel into many flat ones: the IFFT, the cyclic prefix, and the one-tap equalizer, in a working link you can break."
---

# OFDM: Many Slow Carriers Instead of One Fast One

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **OFDM chain**: QAM symbols per subcarrier, IFFT, cyclic prefix, FFT, one-tap equalizer
    - Why the **cyclic prefix** turns the channel into Y[k] = H[k]·X[k]
    - What happens when the echo is **longer than the prefix**
    - Real numbers: Wi-Fi and 5G NR

    **Assumes:** [Inter-Symbol Interference](isi.md), [Flat or Selective, Slow or Fast: The Four Fading Regimes](fading-regimes.md).

---

## 1. The idea

A 20 MHz single-carrier signal has 50 ns symbols, and a 300 ns echo smears each over six neighbours. Split the same 20 MHz
into 64 subcarriers of 312.5 kHz each, and every subcarrier carries one symbol of 3.2 µs: ten times longer than the echo. Each
narrow subcarrier sees a [flat channel](fading-regimes.md), a single complex gain.

The subcarriers overlap in frequency, which looks wasteful but is not: they are **orthogonal**. Each subcarrier's spectrum is a
sinc that crosses zero at the centre of every other subcarrier (see [ICI](ici.md)).

## 2. The chain

| Step | Transmitter | Receiver |
|---|---|---|
| 1 | map bits to QAM symbols $X[k]$, one per subcarrier $k$ | |
| 2 | **IFFT**: $N$ symbols in frequency become $N$ time samples $x[n]$ | **FFT**: back to $Y[k]$ |
| 3 | **cyclic prefix**: copy the last $N_{cp}$ samples to the front | discard the first $N_{cp}$ samples |
| 4 | | **one-tap equalizer**: $\hat X[k] = Y[k]/H[k]$ |

The IFFT is the whole modulator: it is exactly a bank of $N$ oscillators at the subcarrier frequencies, computed in
$N\log_2 N$ operations.

## 3. Why the cyclic prefix works

The echo of one OFDM symbol spills into the next. If the prefix is longer than the echo, the spill lands only in the prefix,
which the receiver throws away. And because the prefix is a copy of the symbol's end, the part the receiver keeps contains a
**circular** convolution with the channel. The FFT turns circular convolution into multiplication:

$$
Y[k] = H[k]\,X[k] + W[k].
$$

<div class="nf-demo" data-demo="c-ofdm2"></div>

Things to try:

- **Defaults** (echo 6 samples, prefix 8): the red echo of symbol 1 ends inside the prefix of symbol 2. The channel is strongly
  frequency-selective (bottom left), yet after dividing each subcarrier by its own $H[k]$ the 16-QAM points are clean:
  EVM −20.8 dB, 23 symbol errors in 2560, all on subcarriers sitting in the fades.
- **Lengthen the echo to 14 samples**: it now reaches past the prefix into the FFT window. EVM jumps to −5 dB and 712 symbols
  are wrong. The constellation is destroyed, however high the SNR.
- **Echo 6, prefix 0**: same failure. Without a prefix the receiver sees a linear, not circular, convolution and the
  subcarriers interfere.
- **Look at the faded subcarriers.** OFDM removes ISI but not fading: a subcarrier in a 15 dB fade gets 15 dB less SNR. Coding
  and interleaving across subcarriers recover those bits (that is [frequency diversity](diversity.md)).

## 4. Real systems

| | Wi-Fi (802.11a/g) | 5G NR (30 kHz numerology) |
|---|---|---|
| Subcarrier spacing | 312.5 kHz | 30 kHz (15·2^μ kHz in general) |
| Useful symbol | 3.2 µs | 33.3 µs |
| Cyclic prefix | 0.8 µs | about 2.3 µs (normal CP) |
| Overhead | 20 % | about 7 % |
| Echo it absorbs | indoor, < 0.8 µs | macro cells, a few µs |

The design rule is the one from [the four regimes](fading-regimes.md): the spacing must be much smaller than the coherence
bandwidth and much larger than the Doppler spread, and the prefix longer than the delay spread.

??? note "The maths: OFDM in matrix form"
    The transmitted samples are $x[n] = \frac{1}{\sqrt N}\sum_{k=0}^{N-1}X[k]\,e^{j2\pi kn/N}$. With a cyclic prefix of
    length $N_{cp} \ge L-1$ for a channel of $L$ taps $h[l]$, the samples kept by the receiver are

    $$
    \mathbf y = \mathbf H_{\text{circ}}\,\mathbf x + \mathbf w,
    $$

    with $\mathbf H_{\text{circ}}$ circulant. Circulant matrices are diagonalised by the DFT matrix $\mathbf F$:
    $\mathbf H_{\text{circ}} = \mathbf F^H\,\mathrm{diag}(H[0],\dots,H[N-1])\,\mathbf F$ with $H[k] = \sum_l h[l]e^{-j2\pi kl/N}$.
    Hence $\mathbf F\mathbf y = \mathrm{diag}(H[k])\,\mathbf X + \mathbf F\mathbf w$: $N$ parallel flat channels.

    The price is the rate loss $N/(N+N_{cp})$ and a peak-to-average power ratio that grows with $N$, since $x[n]$ is a sum of many
    independent terms and close to Gaussian.

## Further reading

- S. B. Weinstein and P. M. Ebert, "Data transmission by frequency-division multiplexing using the discrete Fourier transform," *IEEE Trans. Commun. Technol.*, vol. 19, no. 5, 1971.
- A. Peled and A. Ruiz, "Frequency domain data transmission using reduced computational complexity algorithms," *Proc. IEEE ICASSP*, 1980.
- R. van Nee and R. Prasad, *OFDM for Wireless Multimedia Communications*, Artech House, 2000.
- 3GPP TS 38.211, *NR; Physical channels and modulation*.

---

:octicons-arrow-left-24: [Inter-Symbol Interference](isi.md) &nbsp;·&nbsp; [Inter-Carrier Interference](ici.md) :octicons-arrow-right-24:
