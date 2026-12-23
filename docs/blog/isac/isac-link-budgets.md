---
title: "Two Link Budgets from One Signal: 1/d² Against 1/d⁴"
description: "The same transmission reaches a user with one-way loss and returns from a target with two-way loss; integration gain closes part of the gap."
---

# Two Link Budgets from One Signal: 1/d² Against 1/d⁴

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - One-way (comm) versus two-way (radar) **path loss**
    - The radar's lifeline: **processing gain = B × integration time**
    - Why ISAC sensing range is roughly the **square root** of comm range

    **Assumes:** [What Is ISAC? One Waveform, Two Jobs](isac-introduction.md), [The Radar Range Equation](../sensing/radar-range-equation.md).

---

## 1. Two equations, one transmitter

The user and the target see the same transmitted power, but the user is reached once while the echo must travel out and back:

$$
\mathrm{SNR}_{\rm comm} = \frac{P_tG_tG_r\lambda^2}{(4\pi d)^2\,kTBF},\qquad
\mathrm{SNR}_{\rm radar} = \frac{P_tG_tG_r\lambda^2\sigma}{(4\pi)^3 d^4\,kTBF}\times\underbrace{B\,T_{\rm CPI}}_{\text{processing gain}} .
$$

The comm SNR falls by 20 dB per decade of distance, the echo by 40 dB. The radar compensates by knowing the waveform exactly: it
can correlate over every sample in its coherent processing interval $T_{\rm CPI}$, a gain of $B\,T_{\rm CPI}$ that the comm
receiver, which must decode each symbol on its own, does not get.

<div class="nf-demo" data-demo="i-budget"></div>

Things to try (28 GHz, 30 dBm, 25 dBi antennas, 10 dBsm car, 100 MHz, 1 ms):

- **At 100 m** the user sees 65.6 dB SNR, far more than it needs. The echo arrives at 24.6 dB per sample and reaches 74.6 dB after
  50 dB of processing gain. The car is detectable out to about 3.5 km.
- **Shorten the integration to 0.01 ms** (one OFDM symbol and a bit): the processing gain falls by 20 dB and so does the
  detection range, by a factor of √10.
- **RCS −10 dBsm** (a pedestrian at mmWave): the echo drops 20 dB; detection range shrinks by √10 again.

## 2. What it means for ISAC

Because the echo falls twice as fast in dB, **the sensing coverage of a cell is roughly the square root of its communication
range**, unless the radar integrates longer or uses more array gain. That is why ISAC leans on large arrays (gain on both
transmit and receive), long CPIs (made possible by tracking Doppler) and, for distant targets, on bistatic geometry where a
receiver closer to the target collects the echo.

??? note "The maths: detection range from the equations"
    Setting $\mathrm{SNR}_{\rm radar} = \gamma$ gives

    $$
    d_{\max} = \left(\frac{P_tG_tG_r\lambda^2\sigma\,T_{\rm CPI}}{(4\pi)^3\,kTF\,\gamma}\right)^{1/4},
    $$

    independent of B (more bandwidth adds noise and processing gain in equal measure) and proportional to the fourth root of
    every other factor: 12 dB more power or gain doubles the radar range, while 6 dB doubles the comm range.

**Related:** [Path Loss and the Link Budget](../communication/path-loss-link-budget.md)

## Further reading

- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014.
- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.
- A. Liu, Z. Huang, M. Li, Y. Wan, W. Li, T. X. Han, C. Liu, R. Du, D. K. P. Tan, J. Lu, Y. Shen, F. Colone and K. Chetty, "A survey on fundamental limits of integrated sensing and communication," *IEEE Commun. Surveys Tuts.*, vol. 24, no. 2, 2022.

---

:octicons-arrow-left-24: [What Is ISAC? One Waveform, Two Jobs](isac-introduction.md) &nbsp;·&nbsp; [Time Scales: Communication Versus Radar](isac-time-scales.md) :octicons-arrow-right-24:
