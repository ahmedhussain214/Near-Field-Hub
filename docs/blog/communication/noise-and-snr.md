---
title: "Noise, SNR and Eb/N0"
description: "Where the noise floor comes from: thermal noise density −174 dBm/Hz, bandwidth, noise figure, and how SNR, Es/N0 and Eb/N0 relate. Interactive link-level calculator."
---

# Noise, SNR and Eb/N0

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Thermal noise**: −174 dBm per hertz at room temperature
    - Noise power grows with **bandwidth**; the receiver adds its **noise figure**
    - **SNR**, **Es/N0** and **Eb/N0**: three views of the same ratio
    - What these numbers do to a constellation

    **Assumes:** [I/Q Modulation: From Baseband to the Carrier](iq-modulation.md).

---

## 1. The floor under every link

Electrons in any warm conductor move randomly and produce **thermal noise**, white across all radio frequencies, with power
density $N_0 = k_B T$. At 290 K that is $4\times10^{-21}$ W/Hz, or **−174 dBm/Hz**. A receiver that listens over a bandwidth $B$
collects $N_0 B$, and its amplifiers add more, described by the **noise figure** NF:

$$
N\ [\text{dBm}] = -174 + 10\log_{10}B + \text{NF}.
$$

The **SNR** is the received signal power over this noise power. Detection theory prefers energy ratios: **Es/N0** (energy per
symbol) and **Eb/N0** (energy per bit), which do not depend on how wide the receiver filter is.

<div class="nf-demo" data-demo="c-noise"></div>

Things to try:

- **Default numbers.** 10 MHz and a 7 dB noise figure give a floor of −97 dBm. A −90 dBm signal has an SNR of 7 dB, which for 16-QAM is an Eb/N0 of only 2 dB: the clouds overlap and the bit error rate is about 0.1.
- **Bandwidth ×10.** The noise rises by 10 dB and the SNR falls by 10 dB, but the data rate also grows ×10: wide bandwidths need more received power.
- **Noise figure 2 dB** (a good low-noise amplifier) gains 5 dB, the same as five times more transmit power.
- **QPSK instead of 16-QAM** at the same SNR: 2 bits per symbol instead of 4, so 3 dB more Eb/N0 and far fewer errors.

## 2. Typical numbers

| System | Bandwidth | Noise floor (NF 7 dB) |
|---|---|---|
| LoRa | 125 kHz | −116 dBm |
| LTE, 20 MHz | 20 MHz | −94 dBm |
| 5G NR, 100 MHz (FR1) | 100 MHz | −87 dBm |
| 5G NR, 400 MHz (FR2) | 400 MHz | −81 dBm |
| Sub-THz, 10 GHz | 10 GHz | −67 dBm |

The signal side of this budget, path loss and antenna gains, is the subject of [Path Loss and the Link Budget](path-loss-link-budget.md) in Part 2.

??? note "The maths: SNR, Es/N0 and Eb/N0"
    With received power $P$, symbol rate $R_s = 1/T$ and $k$ bits per symbol ($R_b = kR_s$ for uncoded bits):

    $$
    \mathrm{SNR} = \frac{P}{N_0B},\qquad \frac{E_s}{N_0} = \frac{PT}{N_0} = \mathrm{SNR}\cdot\frac{B}{R_s},\qquad
    \frac{E_b}{N_0} = \frac{E_s}{kN_0} = \mathrm{SNR}\cdot\frac{B}{R_b}.
    $$

    With a root-raised-cosine filter of roll-off $\alpha$, $B = (1+\alpha)R_s$, so $E_s/N_0 = (1+\alpha)\,\mathrm{SNR}$.
    With a code of rate $R$, $E_b$ counts information bits: $E_b/N_0 = E_s/(kR\,N_0)$.

## Further reading

- H. Nyquist, "Thermal agitation of electric charge in conductors," *Phys. Rev.*, vol. 32, 1928.
- H. T. Friis, "Noise figures of radio receivers," *Proc. IRE*, vol. 32, no. 7, 1944.
- A. Goldsmith, *Wireless Communications*, Cambridge University Press, 2005, ch. 2 and 5.

---

:octicons-arrow-left-24: [I/Q Modulation: From Baseband to the Carrier](iq-modulation.md) &nbsp;·&nbsp; [Detection and Bit Error Rate](detection-and-ber.md) :octicons-arrow-right-24:
