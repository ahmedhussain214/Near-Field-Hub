---
title: "Time Scales: Communication Versus Radar"
description: "Samples, symbols, slots and frames on one log axis next to range bins, PRIs and CPIs: how OFDM numerology sets the radar's unambiguous range, ISI-free range, speed and velocity resolution."
---

# Time Scales: Communication Versus Radar

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - Every **time scale** of an OFDM link next to its radar meaning
    - Numerology → radar: **Δf → unambiguous range, CP → ISI-free range, symbol → max speed, CPI → velocity resolution**
    - Coherence time: comm must re-estimate, radar must track
    - A worked example at 28 GHz with μ = 3

    **Assumes:** [Two Link Budgets from One Signal: 1/d² Against 1/d⁴](isac-link-budgets.md), [Doppler Spread and Coherence Time](../communication/doppler-coherence-time.md).

---

## 1. Same clock, different meanings

An OFDM transmitter runs on a ladder of time scales: the sample period $1/B$, the cyclic prefix, the OFDM symbol, the slot
(14 symbols), the subframe (1 ms) and the frame (10 ms). A communication engineer reads them as overhead, latency and the
interval between channel updates. A radar engineer reads **the same numbers** as range bins, pulse repetition intervals and
coherent processing intervals:

| OFDM quantity | Communication meaning | Radar meaning | Sets |
|---|---|---|---|
| sample period 1/B | symbol rate | range-bin time | range resolution **c/2B** |
| subcarrier spacing Δf | ICI robustness, symbol length | frequency step | max unambiguous range **c/2Δf** |
| cyclic prefix $T_{\rm CP}$ | delay-spread guard | echo guard | max ISI-free range **c·T_CP/2** |
| OFDM symbol $T_{\rm sym}$ | one data symbol per subcarrier | pulse repetition interval | max speed **λ/4T_sym** |
| slot / frame | scheduling, latency | coherent processing interval | velocity resolution **λ/2T_CPI** |
| coherence time | how often to re-estimate | how long the target stays coherent | integration strategy |

<div class="nf-demo" data-demo="i-times"></div>

Things to try (μ = 3, 400 MHz, 28 GHz, 60 km/h):

- **Range:** 37.5 cm resolution; unambiguous up to 1.25 km; but the 586 ns cyclic prefix keeps echoes ISI-free only to **88 m**.
  Beyond that, echoes spill into the next symbol and a plain OFDM radar sees an interference floor.
- **Speed:** unambiguous up to 1080 km/h, and 80 slots (10 ms) give 1.9 km/h velocity resolution.
- **μ = 0 (15 kHz).** The CP grows to 4.7 µs (ISI-free to 700 m) and the unambiguous range to 10 km, but the maximum speed
  drops 8 times, and at 60 km/h the Doppler shift is already 10 % of the 15 kHz spacing: strong inter-carrier interference.
- **Coherence time vs CPI.** At 60 km/h the channel decorrelates in ~270 µs, so communication re-estimates every few symbols. The
  radar happily integrates for 10 ms, 37 times longer: it does not need a static channel, only a *predictable* one, and the
  Doppler phase it tracks is exactly its velocity measurement.

## 2. Why the numerology is a sensing parameter

Numerology was chosen for communication: Δf large enough to tolerate Doppler and phase noise, the CP long enough for the
delay spread, slots short enough for latency. Each choice silently sets a radar specification. ISAC designs therefore revisit
it: longer CPs or extended-CP symbols for long-range sensing, sensing reference signals spread over many slots for velocity
resolution, and wide bandwidth parts for range resolution.

??? note "The maths: OFDM radar parameters"
    With N subcarriers spaced Δf, M symbols of length $T_{\rm sym} = 1/\Delta f + T_{\rm CP}$, the periodogram of the
    data-divided OFDM frame has range bins $c/(2N\Delta f) = c/2B$ and Doppler bins $1/(MT_{\rm sym})$, so

    $$
    \Delta R = \frac{c}{2B},\quad R_{\max} = \frac{c}{2\Delta f},\quad \Delta v = \frac{\lambda}{2MT_{\rm sym}},\quad v_{\max} = \pm\frac{\lambda}{4T_{\rm sym}} .
    $$

    For an echo delay $\tau > T_{\rm CP}$ the FFT window of symbol m contains part of symbol m − 1: inter-symbol interference
    whose power grows as $(\tau - T_{\rm CP})/T_{\rm sym}$.

**Related:** [Doppler Processing and the Range–Doppler Map](../sensing/doppler-processing.md)

## Further reading

- C. Sturm and W. Wiesbeck, "Waveform design and signal processing aspects for fusion of wireless communications and radar sensing," *Proc. IEEE*, vol. 99, no. 7, 2011.
- M. Braun, *OFDM Radar Algorithms in Mobile Communication Networks*, PhD thesis, Karlsruhe Institute of Technology, 2014.
- 3GPP TS 38.211, *NR; Physical channels and modulation*.
- J. A. Zhang, F. Liu, C. Masouros, R. W. Heath, Z. Feng, L. Zheng and A. Petropulu, "An overview of signal processing techniques for joint communication and radar sensing," *IEEE J. Sel. Topics Signal Process.*, vol. 15, no. 6, 2021.

---

:octicons-arrow-left-24: [Two Link Budgets from One Signal: 1/d² Against 1/d⁴](isac-link-budgets.md) &nbsp;·&nbsp; [Monostatic, Bistatic and Networked ISAC](isac-architectures.md) :octicons-arrow-right-24:
