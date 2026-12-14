---
title: "Comparing Localization Methods"
description: "ToA, TDoA, AoA and RSS side by side in the same room, with physically linked noise levels, NLOS and a moving target, plus a pros-and-cons table."
---

# Comparing Localization Methods

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - All four classical methods **in the same scene**, with noise tied to bandwidth, SNR, antennas and shadowing
    - What happens under **non-line-of-sight**, and with a moving target
    - A compact **pros and cons** table

---

## 1. One room, four methods

The demo places four anchors in a 20 m × 14 m room and locates the same target four ways. The noise of each method is not
chosen arbitrarily; it follows from the resources:

- **ToA / TDoA**: range noise $\approx \dfrac{c}{2B}\dfrac{1}{\sqrt{2\,\text{SNR}}}$; TDoA has two noisy arrivals per difference.
- **AoA**: angle noise $\approx \dfrac{0.9\cdot 2/M}{\sqrt{2\,\text{SNR}}}$ radians for $M$ antennas per anchor.
- **RSS**: log-normal shadowing of σ dB on a path-loss model with $n = 2.5$.

<div class="nf-demo" data-demo="loc-compare"></div>

Things to try:

- **Bandwidth.** At 10 MHz, timing methods are no better than RSS; at 1 GHz they are centimetre-level.
- **Antennas.** 2 antennas per anchor make AoA the worst; 32 make it competitive, without any synchronisation.
- **NLOS.** Block A1: ToA, TDoA and RSS are pulled in one direction, AoA in another. Everyone is biased; handling NLOS matters more than the choice of method.
- **Move the target.** Watch how each cloud changes shape across the room (geometry, see [DOP](dilution-of-precision.md)).

## 2. Pros and cons

| Method | Accuracy driver | Needs | For | Against |
|---|---|---|---|---|
| **ToA (one-way)** | bandwidth, SNR | synchronised clocks | simple geometry; good DOP inside anchors | clock sync for target; NLOS bias |
| **ToA (two-way / RTT)** | bandwidth, SNR | two-way link | no sync; UWB / Wi-Fi FTM / 5G multi-RTT | air time per anchor; turnaround calibration |
| **TDoA** | bandwidth, SNR | synchronised anchors | target is simple (transmit or receive only); scalable | anchor sync; poor geometry outside anchors |
| **AoA / AoD** | antennas, SNR, calibration | arrays | no sync; one anchor gives a bearing | error grows with distance; multipath bearings |
| **RSS (model)** | shadowing | nothing new | cheapest; any radio | metres of bias; environment- and device-dependent |
| **RSS fingerprinting** | map density, stability | site survey | metre-level indoors with existing Wi-Fi/BLE | map maintenance |
| **Phase-based** | number of tones, phase noise | two-way tone exchange | narrowband radios; sub-metre | ambiguity; multipath |
| **Compressed sensing** | sparsity, SNR, model accuracy | a good dictionary | super-resolution; fewer sensors | grid mismatch; computation |
| **Near-field single anchor** | aperture, frequency, SNR | a large calibrated array | one anchor gives a full position, even narrowband | only within ~0.1·2D²/λ; array cost |

Real systems combine several of them, and add motion models and inertial sensors ([Part 3](kalman-filter.md)).

## Further reading

- A. Bensky, *Wireless Positioning Technologies and Applications*, 2nd ed., Artech House, 2016.
