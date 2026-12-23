---
title: "Channel Hardening by Numbers"
description: "A worked example of channel hardening: one 4-antenna realisation by hand, the exact Gamma statistics for 1 to 256 antennas, fade margins, and the rate when the user knows only the mean."
---

# Channel Hardening by Numbers

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - One channel realisation with **4 antennas**, by hand
    - The exact statistics of **‖h‖²/M**: a table from 1 to 256 antennas
    - Fade margin for 99 % reliability: **20 dB → 0.65 dB**
    - The rate a user gets **knowing only the mean** gain

    **Assumes:** [Channel Hardening](channel-hardening.md).

---

## 1. One realisation by hand

Four antennas, i.i.d. Rayleigh channel with unit average power per antenna. One draw:

| Antenna | $h_m$ | $|h_m|^2$ |
|---|---|---|
| 1 | 0.8 + 0.3j | 0.73 |
| 2 | −0.5 + 1.1j | 1.46 |
| 3 | 0.2 − 0.9j | 0.85 |
| 4 | 1.3 + 0.4j | 1.85 |

With maximum-ratio processing the gain is $\|\mathbf h\|^2/M = 4.89/4 = 1.22$: 0.9 dB above the mean of 1, although the single
antennas range from −1.4 dB to +2.7 dB. Averaging four independent powers has already squeezed the spread. That is channel
hardening.

## 2. The whole distribution

$\|\mathbf h\|^2/M$ is a sum of M independent exponential powers divided by M: a Gamma(M, 1/M) variable with mean 1 and
standard deviation $1/\sqrt M$. Its lower tail is what a link budget must cover:

| Antennas M | Std. dev. | P(gain < ½ mean) | Fade margin for 99 % |
|---|---|---|---|
| 1 | 1.00 | 39 % | **20.0 dB** |
| 4 | 0.50 | 14 % | 6.9 dB |
| 16 | 0.25 | 0.82 % | 2.9 dB |
| 64 | 0.125 | 4 × 10⁻⁷ | 1.4 dB |
| 256 | 0.0625 | 2 × 10⁻²³ | **0.65 dB** |

A single antenna needs a 20 dB fade margin to be reliable 99 % of the time; 64 antennas need 1.4 dB. Quadrupling M roughly halves
the margin in dB once M is large.

<div class="nf-demo" data-demo="c-hardnum"></div>

## 3. Knowing only the mean

Hardening lets the user decode **without downlink pilots**: it treats its effective gain $g = \mathbf h^H\mathbf w$ as its mean
$\mathbb E[g]$ and the fluctuation $g - \mathbb E[g]$ as extra noise. The resulting rate (the *use-and-then-forget*, or hardening,
bound) with MRT and per-antenna SNR ρ is

$$
R_{\rm hard} = \log_2\!\Big(1 + \frac{\rho M}{\rho + 1}\Big),
$$

against $\mathbb E\big[\log_2(1+\rho\|\mathbf h\|^4/M)\big]$ when the user knows its channel exactly:

| ρ per antenna | M = 16 | M = 64 | M = 256 |
|---|---|---|---|
| −10 dB | 1.37 / 1.30 | 2.87 / 2.77 | 4.73 / 4.60 |
| 0 dB | 4.02 / 3.17 | 6.00 / 5.04 | 8.00 / 7.01 |
| 10 dB | 7.24 / 3.96 | 9.30 / 5.89 | 11.3 / 7.87 |

(exact CSI / hardening bound, b/s/Hz). At low per-antenna SNR, the usual massive-MIMO regime where the array gain does the work,
the gap is about 0.1 b/s/Hz. At high per-antenna SNR the bound saturates near $\log_2(1+M)$ because the remaining fluctuation of
the gain, not the noise, limits it; then downlink pilots are worth their cost.

Things to try:

- **M = 1 → 256** with the histogram: the bell narrows like $1/\sqrt M$ and the 1 % mark walks up to the mean.
- **ρ = −10 dB:** the two rate curves almost touch at every M.
- **ρ = +10 dB:** they separate by 3–4 b/s/Hz.

??? note "The maths: the hardening bound with MRT"
    With $\mathbf w = \mathbf h/\sqrt{\mathbb E\|\mathbf h\|^2} = \mathbf h/\sqrt M$, the effective gain is
    $g = \|\mathbf h\|^2/\sqrt M$, so $\mathbb E[g] = \sqrt M$ and $\mathrm{Var}[g] = \mathrm{Var}(\|\mathbf h\|^2)/M = 1$. Writing
    $y = \sqrt\rho\,\mathbb E[g]\,s + \sqrt\rho\,(g - \mathbb E[g])\,s + n$ and treating the middle term as uncorrelated noise gives

    $$
    \mathrm{SINR} = \frac{\rho|\mathbb E[g]|^2}{\rho\,\mathrm{Var}[g] + 1} = \frac{\rho M}{\rho + 1}.
    $$

    For correlated channels $\mathrm{Var}[g]$ grows with $\mathrm{tr}(\mathbf R^2)/\mathrm{tr}(\mathbf R)$, and the bound
    loosens, which is the [hardening measure](channel-hardening.md) at work.

**Related:** [Spectral Efficiency and Power Scaling Laws](massive-mimo-scaling.md)

## Further reading

- B. M. Hochwald, T. L. Marzetta and V. Tarokh, "Multiple-antenna channel hardening and its implications for rate feedback and scheduling," *IEEE Trans. Inf. Theory*, vol. 50, no. 9, 2004.
- T. L. Marzetta, E. G. Larsson, H. Yang and H. Q. Ngo, *Fundamentals of Massive MIMO*, Cambridge University Press, 2016.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.

---

:octicons-arrow-left-24: [WMMSE: Maximising the Sum Rate by Iteration](wmmse.md)
