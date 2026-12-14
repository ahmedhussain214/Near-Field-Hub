---
title: "Symbol Mapping: From Bits to Constellation Points"
description: "How groups of bits become points in the complex plane: BPSK, QPSK, 8-PSK and QAM constellations, Gray labelling, energy per symbol and per bit. Interactive constellation explorer."
---

# Symbol Mapping: From Bits to Constellation Points

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Groups of $k$ bits pick one of $M = 2^k$ **constellation points**
    - Each point is a **complex number**: amplitude and phase of the carrier
    - **Gray labelling**: neighbours differ in one bit
    - Energy per symbol versus **energy per bit**

    **Assumes:** [Channel Coding: Redundancy on Purpose](channel-coding.md).

---

## 1. One point per group of bits

The mapper cuts the coded bit stream into groups of $k$ bits. Each group selects one of $M = 2^k$ points in the complex plane,
the **constellation**. The real part becomes the I (in-phase) component and the imaginary part the Q (quadrature) component of
the transmitted symbol, that is, the amplitude and phase of the carrier during that symbol.

More bits per symbol means more data per second in the same bandwidth, but the points crowd together and noise moves a received
symbol into a neighbour's region more easily.

<div class="nf-demo" data-demo="c-mapping"></div>

Things to try:

- **Read the top strip.** With 16-QAM, every 4 bits form one symbol; the first group `0111` is the point $-0.32 + j0.32$. Switch to 64-QAM: 6 bits per symbol, so the same 24 bits need only 4 symbols.
- **Gray versus natural labels** at 10 dB with 16-QAM: a symbol error costs 1.01 wrong bits on average with Gray labels, 1.35 with natural binary labels. The points are the same; only the bit assignment changed.
- **Lower Eb/N0** until the noise clouds touch the dashed decision boundaries: that is where symbol errors begin.

## 2. Common constellations

| Constellation | Bits per symbol $k$ | Where |
|---|---|---|
| BPSK | 1 | control channels, very low SNR |
| QPSK (4-QAM) | 2 | 5G control and data, satellite |
| 16-QAM | 4 | LTE, 5G, Wi-Fi |
| 64-QAM | 6 | LTE, 5G, Wi-Fi |
| 256 / 1024-QAM | 8 / 10 | 5G (256), Wi-Fi 6 (1024), cable |

Adaptive modulation picks the largest $M$ the current SNR supports: the same link may use QPSK at the cell edge and 256-QAM
next to the base station.

??? note "The maths: square QAM, energy and Gray labels"
    For square $M$-QAM with $m = \sqrt M$ levels per axis, the points are
    $s = c\,\big[(2i - m + 1) + j(2q - m + 1)\big]$, $i, q \in \{0,\dots,m-1\}$. The average energy is
    $E_s = c^2\,\tfrac{2(M-1)}{3}$, so $c = \sqrt{3/(2(M-1))}$ gives $E_s = 1$.

    Each symbol carries $k = \log_2 M$ bits, so the energy per bit is $E_b = E_s/k$ and

    $$
    \frac{E_s}{N_0} = k\,\frac{E_b}{N_0}.
    $$

    A **Gray code** orders the levels of each axis as $g(i) = i \oplus \lfloor i/2\rfloor$, so neighbouring levels differ in one
    bit; the I bits and Q bits are labelled independently. At high SNR almost every symbol error goes to a neighbour, so
    $\mathrm{BER} \approx \mathrm{SER}/k$.

## Further reading

- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008, ch. 3–4.
- 3GPP TS 38.211, *NR; Physical channels and modulation*, sec. 5.1 (modulation mapper).

---

:octicons-arrow-left-24: [Channel Coding: Redundancy on Purpose](channel-coding.md) &nbsp;·&nbsp; [Pulse Shaping and the Nyquist Criterion](pulse-shaping.md) :octicons-arrow-right-24:
