---
title: "Monostatic, Bistatic and Networked ISAC"
description: "Where the sensing receiver sits: co-located (full duplex, free synchronisation), separated (iso-range ellipses, sync errors), or many nodes at once."
---

# Monostatic, Bistatic and Networked ISAC

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - **Monostatic**: free sync, but the receiver listens while the transmitter is on
    - **Bistatic**: iso-range ellipses, resolution c/(2B cos(β/2)), and synchronisation errors
    - **Networked / multistatic** sensing with uplink and downlink signals

    **Assumes:** [Time Scales: Communication Versus Radar](isac-time-scales.md).

---

## 1. Where does the echo go?

- **Monostatic:** the base station that transmits also receives its own echo. Transmitter and receiver share one oscillator, so
  delay and Doppler are measured against a perfect reference. The cost: the receiver listens **while** the transmitter is on,
  and its own leakage is 60–100 dB stronger than any echo ([full duplex](full-duplex-duty-cycle.md)).
- **Bistatic:** another node (a neighbouring base station, or a user) receives the echo. No self-interference, but the receiver
  must learn the transmitter's timing and frequency, and the geometry changes the measurement.
- **Multistatic / networked:** many receivers, or many transmitters, share what they see over the backhaul. Uplink signals from
  users make every user a bistatic transmitter.

<div class="nf-demo" data-demo="i-arch"></div>

Things to try:

- **Drag the target across the baseline.** The path length T → target → R is constant on ellipses whose foci are T and R. Near
  the baseline (bistatic angle β → 180°) the ellipses crowd together and the resolution $c/(2B\cos(\beta/2))$ blows up: a
  target on the line between T and R cannot be ranged at all, because every point on the line has the same path length.
- **Baseline 0.** Monostatic: ellipses become circles and resolution is c/2B everywhere.
- **Clock offset 50 ns.** Every measured path moves by 15 m: two and a half range cells at 50 MHz (c/B = 6 m of path),
  an error created out of nothing but a clock.
- **CFO 500 Hz at 28 GHz.** A false velocity of several km/h, as large as a pedestrian's speed.

## 2. Synchronisation is the price of separation

A monostatic radar is synchronised by construction. A bistatic ISAC receiver inherits communication's synchronisation problem,
at radar accuracy: 1 ns of timing error is 30 cm of path error. Practical fixes use the line-of-sight path between the two
nodes as a reference (its delay and Doppler are known from geometry), GNSS-disciplined clocks, or cross-correlation between
receivers so that offsets cancel.

??? note "The maths: bistatic range and Doppler"
    With transmitter–target distance $R_t$, target–receiver distance $R_r$ and baseline L, the receiver measures
    $R_t + R_r$; the iso-range surface is an ellipsoid with semi-major axis $(R_t+R_r)/2$ and foci at T and R. The bistatic
    Doppler of a target with velocity v is

    $$
    f_D = \frac{2v}{\lambda}\cos\delta\cos\frac{\beta}{2},
    $$

    with δ the angle between the velocity and the bistatic bisector. Both range and Doppler resolution degrade by
    $1/\cos(\beta/2)$, which tends to infinity on the baseline (forward scatter).

**Related:** [MIMO Radar and the Virtual Array](../sensing/mimo-radar.md)

## Further reading

- N. J. Willis, *Bistatic Radar*, 2nd ed., SciTech, 2005.
- R. S. Thomä et al., "Cooperative passive coherent location: a promising 5G service to support road safety," *IEEE Commun. Mag.*, vol. 57, no. 9, 2019.
- J. A. Zhang, F. Liu, C. Masouros, R. W. Heath, Z. Feng, L. Zheng and A. Petropulu, "An overview of signal processing techniques for joint communication and radar sensing," *IEEE J. Sel. Topics Signal Process.*, vol. 15, no. 6, 2021.
- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.

---

:octicons-arrow-left-24: [Time Scales: Communication Versus Radar](isac-time-scales.md) &nbsp;·&nbsp; [Deterministic Versus Random Waveforms](deterministic-vs-random.md) :octicons-arrow-right-24:
