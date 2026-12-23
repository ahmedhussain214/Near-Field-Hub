---
title: "How Each Helps the Other: Sensing-Assisted Communication and Beyond"
description: "Radar echoes keep narrow beams on fast users without beam training; communication networks give radars more viewpoints, synchronisation and backhaul."
---

# How Each Helps the Other: Sensing-Assisted Communication and Beyond

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - **Sensing helps comm:** beam tracking, blockage prediction, channel prediction
    - A worked example: **radar-assisted beam tracking** for a passing vehicle
    - **Comm helps sensing:** networked sensing, cooperative targets, fusion

    **Assumes:** [One Beam, Two Jobs: Pointing at Users, Illuminating Targets](isac-beamforming.md), [Near-Field Beam Training](../communication/near-field-beam-training.md).

---

## 1. Sensing helps communication

Narrow mmWave beams must be aimed. Without sensing, the base station periodically **sweeps** a codebook (beam training) and
holds the best beam until the next sweep: the sweep costs airtime, and between sweeps a fast user drifts out of the beam. With
ISAC, the downlink signal's **echo** reveals the vehicle's angle every frame, so the beam can follow it with no training at all.

<div class="nf-demo" data-demo="i-assist"></div>

Things to try (32 antennas, 60 km/h, training every 100 ms, 1° radar error, 20 dB):

- **Defaults.** Communication only: 5.43 b/s/Hz (4 % training overhead, and deep drops as the vehicle passes close to the base
  station between sweeps). Sensing-assisted: 6.46 b/s/Hz, **19 % more**.
- **128 antennas.** Beams of under 1°: periodic training cannot keep up and sensing's advantage grows.
- **Radar error 5°.** Larger than the beamwidth: tracking jitters out of the beam and the 19 % gain becomes a 19 % loss. Sensing must be
  more accurate than the beam is narrow.

Other ways sensing helps: **blockage prediction** (seeing a truck about to cut the line of sight and handing over early),
**channel prediction** (from tracked scatterers), and **localisation** for scheduling and handover.

## 2. Communication helps sensing

- **More viewpoints:** a network has many base stations; sharing detections over the backhaul turns them into a multistatic
  radar that sees around corners and fills blind spots.
- **Cooperative targets:** a user's device can report its own position or act as a sensing tag; its uplink pilots are a bistatic
  radar measurement of the user and its surroundings.
- **Synchronisation and timing:** the network's own timing infrastructure is what makes bistatic sensing feasible.
- **Illumination for free:** every downlink transmission is a radar pulse that would otherwise have to be paid for in power and
  spectrum.

??? note "The maths: the tracking model"
    The vehicle's angle $\theta(t) = \arctan(x(t)/d_0)$ changes fastest at closest approach, at rate $v/d_0$ rad/s. A beam of
    width about $2/N$ rad (at broadside) goes stale after $2d_0/(Nv)$ seconds: 75 ms for N = 32, $d_0$ = 20 m and 60 km/h. Periodic
    training every $T_{\rm tr}$ fails when $T_{\rm tr}$ exceeds this, while echo-based tracking updates every frame (10 ms) with a
    one-frame prediction; an extended Kalman filter on the echo's delay, Doppler and angle removes most of the lag.

**Related:** [Angle Estimation with Arrays](../sensing/angle-estimation.md)

## Further reading

- F. Liu, W. Yuan, C. Masouros and J. Yuan, "Radar-assisted predictive beamforming for vehicular links: communication served by sensing," *IEEE Trans. Wireless Commun.*, vol. 19, no. 11, 2020.
- N. González-Prelcic, R. Méndez-Rial, S. Rangan and R. W. Heath, "Radar aided beam alignment in mmWave V2I communications supporting antenna diversity," *Proc. ITA*, 2016.
- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.
- J. A. Zhang et al., "An overview of signal processing techniques for joint communication and radar sensing," *IEEE J. Sel. Topics Signal Process.*, vol. 15, no. 6, 2021.

---

:octicons-arrow-left-24: [Duty Cycle and Full Duplex: Listening While Transmitting](full-duplex-duty-cycle.md) &nbsp;·&nbsp; [Radar Versus Communication: 24 Ideas on Convergence, Divergence and Synergy](radar-vs-comm-ideas.md) :octicons-arrow-right-24:
