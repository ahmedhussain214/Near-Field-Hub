---
title: "The Aeronautical Channel from the Gate to Cruise"
description: "The radio channel seen by an aircraft changes with the flight phase: Rayleigh fading at the gate, strong scattering while taxiing, a dominant direct path with a Doppler shift in flight, long echoes from distant terrain. Simulated envelopes and Doppler spectra after Haas's widely used model."
---

# The Aeronautical Channel from the Gate to Cruise

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 8 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The **flight-phase** channel model: parking, taxi, arrival and take-off, en route, air to air
    - **Rice factor**, **Doppler shift** versus **Doppler spread**, and excess delay for each phase
    - Why the en-route channel is mostly a **Doppler-shifted line of sight**
    - Implications for equalisers, pilots, interleaving and diversity

    **Assumes:** [Burst Synchronisation Under Doppler](burst-synchronization.md), [Rayleigh and Rician Fading](../communication/rayleigh-rician-fading.md).

---

## 1. Five channels, not one

Haas's model, built on decades of measurements and widely used to test aeronautical waveforms, splits a flight into phases with
different channel statistics (the air-to-air row is not part of his model; the demo simply reuses the en-route parameters at a
higher relative speed):

| Phase | Rice factor K | Speed | Scattering | Max excess delay | Character |
|---|---|---|---|---|---|
| **Parking** | none (Rayleigh) | 0 to 5.5 m/s | all around | ~7 µs | deep fades, nearly static |
| **Taxi** | ~6.9 dB | ~15 m/s | all around | ~0.7 µs | Rician, slow fades |
| **Arrival / take-off** | ~15 dB | ~120 m/s | about 180° | ~7 µs | strong direct path, some spread |
| **En route** | ~15 dB (2 to 20) | ~250 m/s | narrow beam (~3.5°) near the ground station | up to ~66 µs | Doppler-shifted line of sight, weak long echoes |
| **Air to air** (demo extension) | ~15 dB | up to ~600 m/s relative | narrow | en-route values | very large Doppler, echoes from the surface |

<div class="nf-demo" data-demo="a-chan"></div>

Things to try:

- **En route at 1.1 GHz (default).** Maximum Doppler **917 Hz**; the envelope wanders by only a couple of decibels and is never
  10 dB below its mean. The Doppler spectrum is one sharp line (the direct path) with the weak scattered power clustered next to
  it. **Correct the shift once** and the channel left over changes slowly.
- **Parked at the gate.** No direct path: **Rayleigh** fading, about **3 %** of the time more than 10 dB down, but with only
  tens of hertz of Doppler, so a short burst sees an almost constant channel (possibly a faded one).
- **Taxiing.** Strong scattering from buildings and other aircraft (K ≈ 7 dB), still slow; about **1 %** of the time 10 dB down.
- **Take-off / arrival.** K = 15 dB but scattering from a wide angle: the scattered power spreads over the Doppler band.
- **Air to air.** 500 m/s relative: **1.83 kHz** at L-band. The structure stays simple; the numbers grow.
- **120 MHz.** All Doppler figures shrink ninefold: at VHF, even en route, the channel changes slowly.

## 2. What it means for the receiver

- **Equalisation**: echoes up to tens of microseconds matter for symbol rates above roughly 10 to 100 kbaud; narrowband links
  (25 kHz VHF) see them as flat fading, wideband ones need an equaliser, a cyclic prefix (LDACS OFDM) or spreading that resolves
  the paths.
- **Pilots and tracking**: with a strong direct path, the main job is tracking the shift and its rate; the spread is small, so
  pilots can be sparse once the shift is removed.
- **Fades are about geometry, not scatter**: the deep fades in flight come from the **airframe** (shadowing in turns), the **ground
  reflection** at low altitude (two-ray lobing, see [Designing Radios for Fast-Moving Aircraft](../tactical-links/airborne-radios.md))
  and **interference**, not from Rayleigh scattering. Those last tens of milliseconds to seconds, which is why the next post is
  about interleaving.

Measurement campaigns for UAS command-and-control (Matolak and Sun for NASA, L- and C-band, over water, hilly, mountainous,
suburban and urban terrain) confirm the picture: Rician K-factors typically from about 10 to over 20 dB, two-ray behaviour at low
altitude, and intermittent multipath components from terrain and buildings.

??? note "The maths: Rician channel with a Doppler beam"
    The complex gain is $h(t) = \sqrt{\tfrac{K}{K+1}} e^{j2\pi f_{D,0} t} + \sqrt{\tfrac{1}{K+1}} \tfrac{1}{\sqrt{N}}\sum_{n=1}^{N}
    e^{j(2\pi f_D \cos\theta_n t + \phi_n)}$, where $f_D = v f_c/c$, the direct path arrives at angle $\theta_0$ to the velocity
    ($f_{D,0} = f_D\cos\theta_0$), and the scattered paths' angles $\theta_n$ are drawn uniformly in a beam of width $\beta$ (or the
    full circle on the ground). The Doppler spread of the scattered part is about $f_D \sin\theta_0\,\beta$ for a narrow beam and
    $2f_D$ for a full circle. Excess delays are drawn from an exponential distribution truncated at the phase's maximum.

## Further reading

- E. Haas, "Aeronautical channel modeling," *IEEE Trans. Veh. Technol.*, vol. 51, no. 2, pp. 254–264, 2002.
- P. A. Bello, "Aeronautical channel characterization," *IEEE Trans. Commun.*, vol. 21, no. 5, 1973.
- D. W. Matolak and R. Sun, "Air-ground channel characterization for unmanned aircraft systems, Part III: the suburban and near-urban environments," *IEEE Trans. Veh. Technol.*, vol. 66, no. 8, 2017 (and Parts I, II, IV).
- M. K. Simon and M.-S. Alouini, *Digital Communication over Fading Channels*, 2nd ed., Wiley, 2005.

---

:octicons-arrow-left-24: [Burst Synchronisation Under Doppler](burst-synchronization.md) &nbsp;·&nbsp; [Coding and Interleaving Against Manoeuvre Blockages](coding-interleaving.md) :octicons-arrow-right-24:
