---
title: "Channel Coding: Redundancy on Purpose"
description: "How a channel code adds parity bits so that the receiver can find and correct errors: a hands-on Hamming (7,4) code, code rate, coding gain, and why repetition is a bad code. Interactive demo."
---

# Channel Coding: Redundancy on Purpose

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Parity bits**: structured redundancy the receiver can check
    - The **Hamming (7,4)** code: find and fix one error per block
    - **Code rate** and why Eb/N0 is counted per information bit
    - **Coding gain**, and how far modern codes go

    **Assumes:** [The Communication Chain, End to End](communication-chain.md).

---

## 1. Three parity circles

A channel code adds bits that are **functions of the data**. The receiver recomputes those functions; if they disagree, an
error happened, and the pattern of disagreements says where.

The Hamming (7,4) code is the classic example. Four data bits $d_1\dots d_4$ get three parity bits, each the XOR of three data
bits. Draw three overlapping circles: every circle must contain an **even** number of ones. Flip any one of the seven bits and
a unique set of circles turns odd; the bit lying in exactly those circles is the culprit.

<div class="nf-demo" data-demo="c-coding"></div>

Things to try:

- **Flip $d_1$.** Circles A and B fail and C passes; $d_1$ is the only bit in A and B but not C, so it is flipped back.
- **Flip a parity bit, e.g. $p_1$.** Only circle A fails: the error is in the parity, and the data are untouched.
- **Flip two bits.** The decoder still "corrects" one bit, the wrong one: a Hamming code fixes one error per block, and two errors produce a wrong word.
- **The BER plot.** At 6 dB the Hamming code gives $1.6\times10^{-3}$ against $2.4\times10^{-3}$ uncoded. To reach $10^{-5}$ it needs 9.0 dB instead of 9.6 dB: a **coding gain of 0.6 dB**.
- **Repetition ×3** (send every bit three times, vote) is *worse* than no code, 11.0 dB at $10^{-5}$: it triples the energy spent per information bit and corrects too little in return.

## 2. Rate, gain and modern codes

The **code rate** $R = k/n$ is the fraction of transmitted bits that carry information: 4/7 for Hamming, 1/3 for repetition.
Comparisons are fair only at equal energy **per information bit** $E_b$, so each coded bit gets $R\,E_b$. A good code more than
pays back this dilution.

| Code | Rate | Corrects | Gain at $10^{-5}$ (approx.) | Used in |
|---|---|---|---|---|
| Repetition ×3 | 1/3 | 1 of 3 | negative (hard decisions) | nowhere, as a code on its own |
| Hamming (7,4) | 4/7 | 1 of 7 | 0.6 dB (hard decisions) | memory, teaching |
| Convolutional, K = 7 | 1/2 | many, soft | ≈ 5 dB | Wi-Fi (legacy), satellite |
| Turbo, LDPC, polar | any | near capacity | ≈ 8–9 dB | 4G, 5G, Wi-Fi 6, DVB-S2 |

Modern codes decide with **soft** information (how far each sample is from the decision boundary), use long blocks and
iterative decoding, and work within about 1 dB of the Shannon limit. For rate 1/2 with binary symbols that limit is
$E_b/N_0 \approx 0.19$ dB; see [Capacity](channel-capacity.md) later in this category.

??? note "The maths: generator, parity check and BER"
    With systematic codewords $\mathbf c = [d_1\,d_2\,d_3\,d_4\,p_1\,p_2\,p_3]$,
    $p_1 = d_1\oplus d_2\oplus d_4$, $p_2 = d_1\oplus d_3\oplus d_4$, $p_3 = d_2\oplus d_3\oplus d_4$.
    The parity-check matrix $\mathbf H$ ($3\times7$) satisfies $\mathbf H\mathbf c^T = \mathbf 0$. For a received word
    $\mathbf r = \mathbf c\oplus\mathbf e$ the **syndrome** $\mathbf s = \mathbf H\mathbf r^T = \mathbf H\mathbf e^T$ equals the
    column of $\mathbf H$ at the error position when there is one error.

    With BPSK and hard decisions, each coded bit is wrong with $p = Q\!\left(\sqrt{2R\,E_b/N_0}\right)$. A block fails when two
    or more of its 7 bits are wrong, and the information-bit error rate is about

    $$
    P_b \approx \sum_{j=2}^{7}\frac{j}{7}\binom{7}{j}p^j(1-p)^{7-j},
    $$

    the curve in the demo. Repetition ×3 with majority voting gives $P_b = 3p^2(1-p) + p^3$ with $p = Q(\sqrt{2E_b/3N_0})$.

## Further reading

- R. W. Hamming, "Error detecting and error correcting codes," *Bell Syst. Tech. J.*, vol. 29, no. 2, 1950.
- S. Lin and D. J. Costello, *Error Control Coding*, 2nd ed., Pearson, 2004.
- T. Richardson and R. Urbanke, *Modern Coding Theory*, Cambridge University Press, 2008.

---

:octicons-arrow-left-24: [The Communication Chain, End to End](communication-chain.md) &nbsp;·&nbsp; [Symbol Mapping: From Bits to Constellation Points](symbol-mapping.md) :octicons-arrow-right-24:
