---
title: "What Is ISAC? One Waveform, Two Jobs"
description: "Integrated sensing and communication: one transmitter, one waveform and one band that deliver data and sense the environment. Levels of integration and what each costs."
---

# What Is ISAC? One Waveform, Two Jobs

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - **ISAC** in one sentence: the signal that carries data also illuminates the scene
    - Four levels: **separate, coexisting, time- or band-shared, fully integrated**
    - What integration saves (spectrum, hardware, energy) and what it costs
    - A map of the ISAC series

    **Assumes:** [OFDM Radar](../sensing/ofdm-radar.md).

---

## 1. Two systems that look alike

A radar transmits a known waveform, listens for echoes and estimates where things are and how they move. A communication
system transmits a waveform that carries data and a receiver elsewhere decodes it. Both use antennas, oscillators, mixers,
ADCs and the same bands, increasingly the same mmWave bands with the same phased arrays. **Integrated sensing and communication
(ISAC)** makes the obvious move: let **one waveform do both jobs**. The base station's downlink delivers data to users; its echo,
picked up by the base station itself or by another node, is a radar measurement of everything the signal hit.

## 2. Levels of integration

| Level | What is shared | Example |
|---|---|---|
| Separate systems | nothing | a car's radar and its cellular modem |
| **Coexistence** | spectrum, managed as interference | radar and Wi-Fi in the 5 GHz band with DFS |
| **Shared resources** | hardware, with time or band split | a node that alternates radar frames and data frames |
| **Full integration (ISAC)** | waveform, band, time, hardware | the downlink OFDM signal *is* the radar signal |

<div class="nf-demo" data-demo="i-levels"></div>

Things to try (100 MHz, 15 dB):

- **Integrated waveform.** 503 Mb/s, 1.5 m range resolution, the radar integrating 100 % of the time.
- **Time sharing, 30 % to sensing.** The rate falls to 352 Mb/s and the radar integrates only 30 % of the energy, though it keeps
  the full bandwidth and resolution.
- **Separate bands, 30 % to sensing.** Both run continuously, but the radar's range resolution worsens to 5 m and the rate drops
  by 30 %.

Integration is not free. The radar must now work with **random data** instead of a designed waveform, with **beams pointed at
users** instead of scanning, and, if transmitter and receiver are co-located, while **its own transmitter is on**. Part 2 of this
series examines each of these, alongside the ways the two functions help each other.

## 3. Three flavours of ISAC

- **Communication-centric:** keep a standard comm waveform (5G NR, Wi-Fi) and add sensing on top. Wi-Fi sensing (IEEE 802.11bf)
  and 5G-Advanced sensing are of this kind.
- **Radar-centric:** keep a radar waveform (chirps, phase codes) and embed a few bits in it, e.g. by modulating chirp slopes or
  code phases.
- **Joint design:** optimise the waveform, beams and resources for both, which is where the trade-offs of Part 2 live.

??? note "The maths: one signal model, two receivers"
    The base station sends $\mathbf x(t)$. A user receives $y_{\rm c}(t) = \mathbf h_{\rm c}^H\mathbf x(t) + n_{\rm c}(t)$ and must recover
    the data in $\mathbf x$. The sensing receiver gets

    $$
    \mathbf y_{\rm s}(t) = \sum_\ell \alpha_\ell\,\mathbf b(\theta_\ell)\mathbf a^H(\theta_\ell)\,\mathbf x(t-\tau_\ell)\,e^{j2\pi\nu_\ell t} + \mathbf n_{\rm s}(t)
    $$

    and, knowing $\mathbf x$, must recover the target parameters $(\alpha_\ell, \theta_\ell, \tau_\ell, \nu_\ell)$. The same
    $\mathbf x$ appears in both equations: in one it is the unknown, in the other it is known.

**Related:** [What a Radar Measures](../sensing/radar-introduction.md) · [Precoding in a 2×2 Toy: Reading the Effective Channel](../communication/precoding-toy.md)

## Further reading

- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.
- F. Liu, C. Masouros, A. P. Petropulu, H. Griffiths and L. Hanzo, "Joint radar and communication design: applications, state-of-the-art, and the road ahead," *IEEE Trans. Commun.*, vol. 68, no. 6, 2020.
- J. A. Zhang, F. Liu, C. Masouros, R. W. Heath, Z. Feng, L. Zheng and A. Petropulu, "An overview of signal processing techniques for joint communication and radar sensing," *IEEE J. Sel. Topics Signal Process.*, vol. 15, no. 6, 2021.
- C. Sturm and W. Wiesbeck, "Waveform design and signal processing aspects for fusion of wireless communications and radar sensing," *Proc. IEEE*, vol. 99, no. 7, 2011.

---

:octicons-arrow-left-24: [ISAC](index.md) &nbsp;·&nbsp; [Two Link Budgets from One Signal: 1/d² Against 1/d⁴](isac-link-budgets.md) :octicons-arrow-right-24:
