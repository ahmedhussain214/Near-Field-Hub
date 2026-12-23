---
title: "Coding and Interleaving Against Manoeuvre Blockages"
description: "Airborne links lose the signal in bursts: an antenna shadowed in a turn, a hop landing on a jammer, a ground-reflection null. How Reed–Solomon codes with interleaving turn bursts into scattered erasures, how deep the interleaver must be, and what it costs in latency."
---

# Coding and Interleaving Against Manoeuvre Blockages

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The **burst-error** nature of airborne fades and jamming
    - **Reed–Solomon** codes and **erasures**: why knowing where the errors are doubles the correction power
    - **Interleaver depth** versus blockage length, and the **latency** it adds
    - Alternatives: antenna diversity, frequency hopping, retransmission, and how Link 16 combines them

    **Assumes:** [The Aeronautical Channel from the Gate to Cruise](aeronautical-channel.md), [Channel Coding](../communication/channel-coding.md).

---

## 1. Errors come in bursts

An airborne link rarely fails one bit at a time. A wing blocks the antenna for the duration of a turn (tens of milliseconds to
seconds), a hop lands on a jammer or a co-site transmitter, the aircraft flies through a ground-reflection null. A good code can
correct a few errors per codeword, but not hundreds in a row. The answer is to **interleave**: write several codewords into rows,
transmit by columns, so that a burst of consecutive symbols is spread across many codewords, each of which only loses a few.

<div class="nf-demo" data-demo="a-ilv"></div>

Things to try:

- **Defaults (RS(31,15) codewords, 40 ms blockage, 10 k symbols/s, depth 16).** The burst erases **400** consecutive symbols; each
  codeword can recover up to **16 erasures**, so the burst must be spread over at least **25** codewords. At depth 16 about **43 %**
  of the affected codewords are lost.
- **Depth 32.** No codeword is lost, but the interleaver adds about **99 ms** of delay at each end: deep interleaving and low
  latency pull in opposite directions.
- **Blockage 150 ms.** Now a depth of **94** is needed; at depth 32, 72 % of codewords are lost. A long manoeuvre is better handled
  by **antenna diversity** than by ever deeper interleaving.
- **100 k symbols/s.** The same 150 ms erases 15 000 symbols: faster links need proportionally deeper interleavers in symbols,
  although the delay in milliseconds stays similar.
- **2 k symbols/s with a 40 ms blockage.** Only depth 5 is needed, but depth 16 already costs **248 ms**: slow links run out of
  latency budget first.

## 2. Erasures are cheaper than errors

A Reed–Solomon code with n − k parity symbols can correct t errors and e erasures as long as 2t + e ≤ n − k. An **erasure** is a
symbol the receiver knows is bad: a hop that was jammed, a slot with no detected preamble, a burst with very low signal strength.
Marking those as erasures rather than guessing them doubles the correction power. Airborne receivers therefore measure the
quality of each hop or pulse and pass that information to the decoder.

## 3. How a real link combines the tools

Link 16 shows the full toolbox: Reed–Solomon (31,15) coding of 5-bit symbols, symbol **interleaving** within a slot, **frequency
hopping** of every pulse across 51 frequencies (so a narrowband jammer or a fade hits only some pulses), optional **double-pulse**
transmission of each symbol for robustness, and **CCSK** non-coherent detection. On top of that, platforms carry **top and bottom
antennas** and switch between them ([antennas on the airframe](airframe-antennas.md)), and the network design repeats important
messages in later slots instead of relying on acknowledgements.

| Tool | Handles | Cost |
|---|---|---|
| Interleaving + coding | bursts up to the interleaver span | latency, memory |
| Erasure decoding | known-bad hops or slots | a reliable quality measure |
| Frequency hopping | narrowband jammers and frequency-selective fades | synthesiser speed, network time |
| Antenna diversity | airframe shadowing | a second antenna, cable, switch |
| Retransmission (ARQ) | anything, eventually | latency, a return channel, capacity |
| Repetition in the network plan | lost slots | capacity |

??? note "The maths: Reed–Solomon erasure decoding and block interleaving"
    An RS$(n,k)$ code over GF($2^m$) has minimum distance $d = n - k + 1$ and corrects any combination with $2t + e \le n - k$.
    For RS(31,15): up to 8 errors, or 16 erasures. A block interleaver of depth $D$ writes $D$ codewords as rows and reads columns,
    so a burst of $B$ consecutive symbols puts about $\lceil B/D \rceil$ erasures into each of $\min(D, B)$ codewords; all survive
    if $\lceil B/D\rceil \le n - k$. The interleaver must fill before transmission and the de-interleaver before decoding, adding
    about $D\,n$ symbol periods at each end.

## Further reading

- S. Lin and D. J. Costello, *Error Control Coding*, 2nd ed., Prentice Hall, 2004.
- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008.
- Northrop Grumman, *Understanding Voice and Data Link Networking*, Northrop Grumman Mission Systems, 2014.
- C. Kopp, "Network centric warfare fundamentals – Part 3: JTIDS/MIDS," *Defence Today*, 2005.

---

:octicons-arrow-left-24: [The Aeronautical Channel from the Gate to Cruise](aeronautical-channel.md) &nbsp;·&nbsp; [Antennas on an Airframe: Placement, Shadowing and Diversity](airframe-antennas.md) :octicons-arrow-right-24:
