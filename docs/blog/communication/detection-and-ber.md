---
title: "Detection and Bit Error Rate"
description: "How a receiver decides which symbol was sent: the matched filter, nearest-point (maximum-likelihood) detection, decision regions, and bit error rate curves for BPSK to 64-QAM. Interactive demo."
---

# Detection and Bit Error Rate

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **matched filter** maximizes the SNR of each sample
    - **Maximum-likelihood detection** in Gaussian noise: pick the nearest point
    - **Decision regions** and where errors come from
    - **BER curves**: the price of more bits per symbol

    **Assumes:** [Noise, SNR and Eb/N0](noise-and-snr.md).

---

## 1. Nearest point wins

After down-conversion the receiver passes the signal through a filter **matched** to the transmitted pulse, its time-reversed
conjugate, and samples once per symbol. Each sample is the transmitted point plus Gaussian noise. In Gaussian noise the most
likely transmitted point is simply the **nearest** one, so the plane is cut into **decision regions** and a symbol error occurs
when noise pushes a sample across a boundary.

The probability of that is a **Q-function** of the distance to the boundary over the noise standard deviation. That is why BER
curves fall like waterfalls: each extra dB of Eb/N0 divides the error rate by a growing factor.

<div class="nf-demo" data-demo="c-detect"></div>

Things to try:

- **16-QAM at 12 dB.** About 33 symbol errors in 50 000; the measured BER, $1.7\times10^{-4}$, matches the theory ($1.4\times10^{-4}$) within the random spread.
- **Required Eb/N0** for $10^{-3}$: 6.8 dB for BPSK and QPSK, 10.5 dB for 16-QAM. For $10^{-6}$: 10.5 dB and 14.4 dB.
- **BPSK versus QPSK.** They share one curve: QPSK is two BPSK signals on cosine and sine, so it doubles the rate at the same Eb/N0.
- **Watch the red points**: errors are almost always to a neighbouring point, which is why Gray labelling matters.

## 2. Error rates

| Modulation | BER (Gray, high SNR) | Eb/N0 for $10^{-3}$ |
|---|---|---|
| BPSK, QPSK | $Q\big(\sqrt{2E_b/N_0}\big)$ | 6.8 dB |
| 8-PSK | $\tfrac23 Q\big(\sqrt{6E_b/N_0}\sin\tfrac\pi8\big)$ | 10.0 dB |
| 16-QAM | $\tfrac34 Q\big(\sqrt{\tfrac45 E_b/N_0}\big)$ | 10.5 dB |
| 64-QAM | $\tfrac7{12} Q\big(\sqrt{\tfrac27 E_b/N_0}\big)$ | 14.8 dB |

These are **AWGN** curves. With fading (Part 2) the curves flatten dramatically, and diversity (Part 3) steepens them again.

??? note "The maths: matched filter and ML detection"
    For $r(t) = s\,p(t) + w(t)$ with white noise of density $N_0$, the filter $h(t)$ that maximizes the output SNR at $t = 0$ is
    $h(t) = p^*(-t)$ (Cauchy–Schwarz), giving $\mathrm{SNR} = E_s/N_0$. The sample is $y = s + n$, $n\sim\mathcal{CN}(0, N_0)$.

    The maximum-likelihood decision maximizes $p(y\,|\,s) \propto e^{-|y - s|^2/N_0}$, so

    $$
    \hat s = \arg\min_{s\in\mathcal S}|y - s|^2 .
    $$

    For BPSK ($\pm\sqrt{E_b}$), an error needs the noise to exceed $\sqrt{E_b}$ along one axis:
    $P_b = Q\big(\sqrt{2E_b/N_0}\big)$, with $Q(x) = \tfrac12\mathrm{erfc}(x/\sqrt2)$. For square $M$-QAM with Gray labels,
    $P_b \approx \frac4k\big(1 - \frac1{\sqrt M}\big)Q\!\left(\sqrt{\frac{3k}{M-1}\frac{E_b}{N_0}}\right)$, $k = \log_2M$.

## Further reading

- D. O. North, "An analysis of the factors which determine signal/noise discrimination in pulsed-carrier systems," RCA Tech. Rep., 1943 (reprinted *Proc. IEEE*, 1963).
- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008, ch. 4.
- M. K. Simon and M.-S. Alouini, *Digital Communication over Fading Channels*, 2nd ed., Wiley, 2005.

---

:octicons-arrow-left-24: [Noise, SNR and Eb/N0](noise-and-snr.md) &nbsp;·&nbsp; [Synchronization: Timing, Frequency and Phase](synchronization.md) :octicons-arrow-right-24:
