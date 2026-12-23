---
title: "Link 16: TDMA, CCSK and 77 000 Hops per Second"
description: "How Link 16 works at the physical layer: a 12.8-minute epoch of 7.8125 ms time slots, 32-chip CCSK pulses at 5 Mchip/s, a new frequency every 13 microseconds, Reed-Solomon coding and packing modes."
---

# Link 16: TDMA, CCSK and 77 000 Hops per Second

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - **TDMA**: epochs, frames, slots, sets A/B/C and recurrence rate numbers
    - Inside a **7.8125 ms slot**: jitter, synchronisation, message pulses, propagation guard
    - **CCSK**: five bits per pulse as one of 32 rotations of a 32-chip sequence
    - **Hopping** over 51 frequencies avoiding IFF, and the **packing** modes (28.8 to 115.2 kb/s)

    **Assumes:** [A Field Guide to NATO and Tactical Waveforms](nato-waveforms.md), [Frequency Hopping: Moving Away from the Jammer](fhss.md).

---

## 1. Time: epochs, frames and slots

Link 16 (JTIDS/MIDS terminals, TADIL J in US terms) is a **time-division** network: every terminal shares one channel by
transmitting only in its own time slots, according to a plan loaded before the mission.

- One **time slot** lasts 7.8125 ms: 128 slots per second.
- A **frame** is 12 s: 1536 slots. An **epoch** is 12.8 minutes: 64 frames, 98 304 slots.
- Slots are split into three interleaved **sets** A, B and C (A0, B0, C0, A1, B1, …), 32 768 slots each per epoch.
- A **time-slot block** is named by set, starting index and **recurrence rate number (RRN)**: RRN r gives 2ʳ slots per epoch,
  spread evenly. RRN 15 is a whole set; RRN 6 is one slot per frame.

All terminals must agree on time to within a fraction of a pulse. One unit acts as the **network time reference (NTR)**; the
others synchronise to it with **round-trip timing (RTT)** messages and from the precise position reports (PPLI) of other units,
a by-product of which is a relative navigation capability.

## 2. Inside a slot, and inside a pulse

<div class="nf-demo" data-demo="t-l16"></div>

The slot view is an **approximate** budget reconstructed from public descriptions: a random **jitter** delay (making the
transmit instant unpredictable), synchronisation and time-refinement pulses, the header and data pulses, and a **propagation
guard** so that a receiver 300 nautical miles away (1.85 ms of flight time) hears the whole message before the next slot. Things
to try:

- **Standard packing, normal range.** 3 words per slot, each symbol sent twice (double pulse): about 2.6 ms is left for jitter.
- **Packed-4, single pulse.** 12 words per slot (115.2 kb/s if one terminal owned every slot), but the jitter shrinks to about
  0.4 ms: more data, less anti-jam margin.
- **Packed-4 with extended range (500 nmi).** The 3.09 ms guard no longer fits: high packing and long range exclude each other.
- **RRN 6 versus 12.** A block of RRN 6 transmits every 12 s; RRN 12 every 188 ms. Fast-moving tracks need high recurrence
  rates; the network designer's job is to share the 98 304 slots of an epoch among all message types.
- **Pulse view.** Every 13 µs pulse (6.4 µs of signal, 6.6 µs of dead time) sits on a new frequency among 51 channels spaced
  3 MHz apart in 969 to 1206 MHz, about 77 000 hops per second. The two gaps keep clear of **1030 and 1090 MHz**, where IFF and
  secondary surveillance radar operate; TACAN/DME share the band too.

Data rates follow from the packing: 3, 6 or 12 words of 75 bits (70 message + 5 parity) per 7.8125 ms slot give **28.8, 57.6
or 115.2 kb/s**.

## 3. CCSK: five bits in 32 chips

Each pulse carries one **5-bit symbol** as one of 32 cyclic rotations of a fixed 32-chip sequence, **cyclic code-shift keying**.
The chips go out at 5 Mchip/s as minimum-shift keying (continuous phase, constant envelope, efficient amplifiers). The receiver
correlates against all 32 rotations and picks the largest.

<div class="nf-demo" data-demo="t-ccsk"></div>

CCSK is near-orthogonal 32-ary signalling: it needs less Eb/N0 than BPSK for the same error rate once the SNR is moderate, and
every pulse carries its own spreading gain. Symbols are protected by **Reed-Solomon** codes, (31,15) for message data and a
shorter code for the header, which correct lost or jammed pulses; the double-pulse modes add repetition on top. Together with hopping,
jitter and encryption of the chip sequence (TRANSEC), this makes Link 16 hard to jam, intercept or spoof.

??? note "The maths: slot arithmetic"
    Slots per epoch for RRN $r$: $2^r$; repetition interval $768\ \text{s}/2^r$. Message throughput of a block:
    $2^r \times w \times 70\ \text{bits} / 768\ \text{s}$ for $w$ words per slot. Pulses per message (approximate): header
    16 RS symbols and data $31w$ symbols, each sent once (single pulse) or twice (double pulse), plus 40 synchronisation pulses;
    packed-2 double pulse gives $2(16 + 186) + 40 = 444$ pulses. At 13 µs per pulse that is 5.77 ms of the 7.8125 ms slot.

## Further reading

- Northrop Grumman, *Understanding Voice and Data Link Networking*, Northrop Grumman Mission Systems, 2014.
- "Joint Tactical Information Distribution System," Wikipedia (overview of the JTIDS/MIDS Link 16 waveform), accessed December 2026.
- STANAG 5516 / MIL-STD-6016, *Tactical Data Exchange: Link 16* (the controlling standards; distribution limited).
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.

---

:octicons-arrow-left-24: [A Field Guide to NATO and Tactical Waveforms](nato-waveforms.md) &nbsp;·&nbsp; [Automatic Modulation Classification](modulation-classification.md) :octicons-arrow-right-24:
