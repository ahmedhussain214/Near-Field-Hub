---
title: "Channel Capacity: AWGN, Fading and Bandwidth"
description: "Shannon's limit and what it means in practice: log2(1+SNR), ergodic and outage capacity of fading channels, the gap of uncoded QAM, and the bandwidth limit."
---

# Channel Capacity: AWGN, Fading and Bandwidth

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Shannon capacity** log₂(1 + SNR) and what "capacity" promises
    - Two capacities of a fading channel: **ergodic** and **outage**
    - The **gap** between uncoded QAM and capacity, closed by coding
    - Why more bandwidth stops helping: the **power-limited** regime and −1.59 dB

    **Assumes:** [Noise, SNR and Eb/N0](noise-and-snr.md), [Rayleigh and Rician Fading](rayleigh-rician-fading.md).

---

## 1. Shannon's limit

For a channel with additive white Gaussian noise, no scheme can carry more than

$$
C = B\log_2(1 + \mathrm{SNR})\ \ \text{bit/s},
$$

and some scheme can get arbitrarily close with an arbitrarily small error rate, given long enough codes. Every +3 dB of SNR
at high SNR buys one more bit per second per hertz.

## 2. Two capacities when the channel fades

When the gain $h$ fades, "the" capacity depends on how long a codeword is compared with the fades:

- **Ergodic capacity**: each codeword spans many independent fades (fast fading, or interleaving across time and frequency). The
  rate is the average $\mathbb E[\log_2(1+\mathrm{SNR}\,|h|^2)]$.
- **Outage capacity**: each codeword sees one fade ([slow fading](fading-regimes.md)). No rate is safe for every fade; the
  rate $C_\varepsilon$ is the largest one that fails with probability at most $\varepsilon$.

<div class="nf-demo" data-demo="c-cap"></div>

Things to try:

- **At 10 dB**: AWGN 3.46 bit/s/Hz, Rayleigh ergodic 2.91 bit/s/Hz (fading costs surprisingly little when you can average
  over it), but with 1 % outage only **0.14 bit/s/Hz**. A single slow fade is brutal; that is why diversity matters.
- **At 20 dB with 10 % outage**: 3.53 bit/s/Hz against 6.66 for AWGN.
- **The orange dots**: uncoded QAM at a bit error rate of $10^{-6}$. QPSK needs 13.5 dB for 2 bit/s/Hz, where capacity needs
  4.8 dB: a gap of about 9 dB. Modern LDPC and polar codes close all but about 1 dB of it.
- **Right panel**: with a fixed received power, bandwidth helps a lot while the SNR is high and almost nothing once it drops
  below 0 dB. Capacity saturates at $(P/N_0)\log_2 e$.

## 3. Two regimes

| | Bandwidth-limited | Power-limited |
|---|---|---|
| SNR | high (≫ 0 dB) | low (≪ 0 dB) |
| Capacity | $\approx B\log_2\mathrm{SNR}$ | $\approx (P/N_0)\log_2 e$, almost independent of $B$ |
| Extra power | +1 bit/s/Hz per 3 dB | doubles the rate |
| Extra bandwidth | almost doubles the rate | adds almost nothing |
| Examples | cellular near the base station, Wi-Fi | deep-space links, cell edge |

The limit of the power-limited regime gives the most famous number in communications: reliable transmission needs
$E_b/N_0 > \ln 2 = -1.59$ dB, whatever the bandwidth.

??? note "The maths: ergodic, outage and the Shannon limit"
    **Ergodic capacity** of Rayleigh fading ($|h|^2$ exponential), average SNR $\bar\gamma$:

    $$
    \bar C = \mathbb E\big[\log_2(1+\bar\gamma|h|^2)\big] = \log_2(e)\,e^{1/\bar\gamma}\,E_1(1/\bar\gamma),
    $$

    with $E_1$ the exponential integral. By Jensen's inequality $\bar C \le \log_2(1+\bar\gamma)$.

    **Outage capacity**: $P(\log_2(1+\bar\gamma|h|^2) < C_\varepsilon) = \varepsilon$ gives, for Rayleigh fading,

    $$
    C_\varepsilon = \log_2\!\big(1 + \bar\gamma\,F^{-1}(\varepsilon)\big),\qquad F^{-1}(\varepsilon) = -\ln(1-\varepsilon) \approx \varepsilon .
    $$

    **Shannon limit**: with $\mathrm{SNR} = \frac{E_b}{N_0}\frac{R}{B}$ and $R \le C$, spectral efficiency $\eta = R/B$ requires
    $E_b/N_0 \ge (2^\eta - 1)/\eta$, which tends to $\ln 2$ as $\eta \to 0$.

## Further reading

- C. E. Shannon, "A mathematical theory of communication," *Bell Syst. Tech. J.*, vol. 27, 1948.
- L. H. Ozarow, S. Shamai and A. D. Wyner, "Information theoretic considerations for cellular mobile radio," *IEEE Trans. Veh. Technol.*, vol. 43, no. 2, 1994.
- D. Tse and P. Viswanath, *Fundamentals of Wireless Communication*, Cambridge University Press, 2005, ch. 5.
- A. Goldsmith, *Wireless Communications*, Cambridge University Press, 2005, ch. 4.

---

:octicons-arrow-left-24: [Diversity: Beating Fades with Independent Copies](diversity.md) &nbsp;·&nbsp; [MIMO: The SVD and Water-Filling](mimo-svd-waterfilling.md) :octicons-arrow-right-24:
