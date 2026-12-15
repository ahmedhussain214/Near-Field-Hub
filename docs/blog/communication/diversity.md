---
title: "Diversity: Beating Fades with Independent Copies"
description: "Why two antennas are worth far more than 3 dB on a fading channel: diversity order, maximum-ratio and selection combining, with a live demo."
---

# Diversity: Beating Fades with Independent Copies

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why fading makes the error rate fall only as **1/SNR**
    - **Diversity**: independent copies rarely fade together
    - **Maximum-ratio** versus **selection** combining
    - Sources of diversity: space, frequency, time, and polarization

    **Assumes:** [Rayleigh and Rician Fading](rayleigh-rician-fading.md).

---

## 1. The problem: deep fades

On a [Rayleigh channel](rayleigh-rician-fading.md) almost every bit error happens during a deep fade, and deep fades are only
linearly rare: the power is 10 dB below average 10 % of the time, 20 dB below 1 % of the time. The BPSK error rate therefore
falls as $1/(4\,\mathrm{SNR})$ instead of exponentially.

## 2. The fix: more than one copy

If the receiver gets $L$ copies that fade **independently**, all of them must fade at once for an error. That happens with
probability roughly (probability of one fade)$^L$, so the error rate falls as $\mathrm{SNR}^{-L}$. $L$ is the **diversity order**.

<div class="nf-demo" data-demo="c-div"></div>

Things to try:

- **L = 1 at 10 dB**: the SNR dips below 0 dB about 13 % of the time, and the BER is $2.3\times10^{-2}$.
- **L = 2, MRC**: the black curve rarely dips at all, and the BER is $1.6\times10^{-3}$, fourteen times lower with the same
  power per antenna.
- **L = 4**: $9.7\times10^{-6}$. On the BER plot, each curve is steeper than the last: the slope *is* the diversity order.
- **Selection combining with L = 2**: $2.9\times10^{-3}$, the same slope as MRC but shifted right; it uses only the best branch and
  wastes the others' power.

## 3. Where the copies come from

| Diversity | How | Needs |
|---|---|---|
| **Space** | several antennas | spacing of about half a wavelength or more in rich scattering |
| **Frequency** | spread the data over subcarriers with coding and interleaving | bandwidth larger than the [coherence bandwidth](delay-spread-coherence-bandwidth.md) |
| **Time** | interleaving and retransmission | delay longer than the [coherence time](doppler-coherence-time.md) |
| **Polarization** | two orthogonal polarizations | depolarizing scatterers |

Transmit antennas can also give diversity, without channel knowledge, with space-time codes such as Alamouti's. With many
antennas, diversity becomes [channel hardening](channel-hardening.md): the combined channel hardly fades at all.

??? note "The maths: MRC and the diversity order"
    With branch gains $h_l$ and the same symbol on every branch, MRC weights each branch by $h_l^*$, so the combined SNR is the sum
    $\gamma = \sum_l \bar\gamma\,|h_l|^2$, a chi-square variable with $2L$ degrees of freedom. For BPSK,

    $$
    P_b = \left(\frac{1-\mu}{2}\right)^{L}\sum_{k=0}^{L-1}\binom{L-1+k}{k}\left(\frac{1+\mu}{2}\right)^{k},
    \qquad \mu = \sqrt{\frac{\bar\gamma}{1+\bar\gamma}},
    $$

    which behaves as $\binom{2L-1}{L}(4\bar\gamma)^{-L}$ at high SNR. **Selection** keeps $\max_l|h_l|^2$, whose distribution is
    $(1-e^{-x/\bar\gamma})^L$: the same order $L$ but a smaller mean.

## Further reading

- D. G. Brennan, "Linear diversity combining techniques," *Proc. IRE*, vol. 47, no. 6, 1959.
- S. M. Alamouti, "A simple transmit diversity technique for wireless communications," *IEEE J. Sel. Areas Commun.*, vol. 16, no. 8, 1998.
- D. Tse and P. Viswanath, *Fundamentals of Wireless Communication*, Cambridge University Press, 2005, ch. 3.
- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008, ch. 13.

---

:octicons-arrow-left-24: [Inter-Carrier Interference](ici.md) &nbsp;·&nbsp; [Channel Capacity: AWGN, Fading and Bandwidth](channel-capacity.md) :octicons-arrow-right-24:
