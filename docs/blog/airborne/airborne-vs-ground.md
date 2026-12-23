---
title: "What Makes an Airborne Radio Different"
description: "Speed, altitude and the airframe change almost every number a radio designer works with: Doppler, coherence time, range, delay, the channel itself, power, cooling and certification. A side-by-side tour of airborne versus ground and mobile radios."
---

# What Makes an Airborne Radio Different

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 8 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - Why **speed and altitude** change Doppler, coherence time, range and delay by one to two orders of magnitude
    - Why the airborne channel is usually **one strong path** (Rician), not the rich scattering of a city
    - The **non-RF differences**: size, weight, power, cooling, vibration, lightning, certification, decades of service
    - A map of this series, from the radio's interior to data links and airworthiness

    **Assumes:** [Doppler and Coherence Time](../communication/doppler-coherence-time.md), [Path Loss and the Link Budget](../communication/path-loss-link-budget.md).

---

## 1. Same physics, very different numbers

A handset, a base station and an aircraft radio obey the same equations: free-space loss grows with distance and frequency,
Doppler grows with speed and carrier frequency, noise is set by temperature and bandwidth. What differs is where on those curves
each one lives. A pedestrian moves at 1.5 m/s and holds a phone 1.5 m above the street; a fighter moves at 550 m/s at 10 km
altitude. Those two numbers alone move the design by one or two orders of magnitude in almost every direction.

<div class="nf-demo" data-demo="a-diff"></div>

Things to try:

- **Defaults (1.1 GHz, Doppler).** Two fighters closing see **4.04 kHz** of Doppler, about 17 times more than two cars on a
  highway, and their channel stays coherent for only about **105 µs**. Any receiver that needs a stable phase reference must
  re-estimate it every few tens of microseconds, or avoid needing one.
- **15 GHz (Ku-band, the band of wideband sensor downlinks).** The shift grows to **55 kHz** and the coherence time falls to
  **7.7 µs**. At high carrier frequencies, Doppler becomes a first-order design driver, not a correction.
- **120 MHz (VHF air band).** Still 440 Hz for two fighters: small compared with a 25 kHz channel, which is one reason simple AM
  voice and narrowband data survived so long at VHF.
- **Quantity: line-of-sight reach.** An airliner at cruise sees a 10 m mast out to about **445 km**; a handset's geometric horizon
  is a few kilometres, and buildings end its link long before. Airborne links are **range-limited by the curvature of the Earth**
  far more often than by power.
- **Quantity: path loss and delay at that reach.** Hundreds of kilometres mean 140 to 160 dB of free-space loss and more than a
  millisecond of propagation delay, which shapes guard times in time-division links.

## 2. A channel with one dominant path

In a city, a handset receives dozens of reflections of comparable strength from buildings: **Rayleigh fading**, rich multipath,
delay spreads of microseconds. An aircraft in flight sees mostly the **direct line of sight**, plus weaker echoes from the ground
or sea near the other end. That is a **Rician channel** with a large K-factor (often 10 to 20 dB), a dominant Doppler shift
rather than a broad Doppler spread, and occasional long echoes (tens of microseconds) from distant terrain. Section 8 of this
series (the [aeronautical channel](aeronautical-channel.md)) shows how the picture changes from the gate to cruise.

Consequences for the design:

| Aspect | Ground / cellular | Airborne |
|---|---|---|
| Dominant impairment | multipath fading, shadowing by buildings | Doppler and Doppler rate, long range, airframe shadowing in manoeuvres |
| Channel type | Rayleigh, many paths | Rician (strong LOS) in flight, Rayleigh at the gate |
| Doppler | tens to hundreds of Hz | kHz to tens of kHz |
| Range | metres to a few km per cell | tens to hundreds of km, horizon-limited |
| Delay | microseconds | up to milliseconds (LOS), 250 ms (GEO satellite) |
| Infrastructure | dense base stations | sparse ground stations, other aircraft as relays, satellites |
| Topology | star (cell) | star (air–ground), mesh (air–air), relay, satellite |

## 3. The differences that have nothing to do with radio waves

A ground radio sits in an air-conditioned shelter on mains power and can be replaced next week. An airborne radio must:

- fit **size, weight and power (SWaP)** budgets where every kilogram costs fuel or payload, run from the aircraft's
  **28 V DC or 115 V / 400 Hz AC** bus with its transients and dropouts, and shed its heat with **forced air or conduction**
  through thin air at altitude;
- survive **−55 °C to +70 °C** (and more), rapid decompression, vibration, shock, humidity, salt fog, fluids, **lightning** and
  **high-intensity radiated fields (HIRF)**: the DO-160 and MIL-STD-810/461 test regimes;
- share the airframe with dozens of other transmitters and receivers within a few metres (**co-site interference**);
- be **certified**: shown to be safe, with software and complex hardware developed to a level of rigour set by what happens if it
  fails (DO-178C, DO-254, ARP4754 and ARP4761);
- stay in service for **20 to 40 years**, with spares, obsolescence management and interoperability with older equipment.

Those constraints explain much of what follows: constant-envelope modulation (efficient amplifiers produce less heat),
non-coherent detection (robust and simple), top-and-bottom antennas (shadowing), deep interleaving (manoeuvre fades),
conservative designs (certification is expensive to repeat) and long-lived standards (ACARS dates from 1978).

## 4. Map of the series

1. **Foundations**: this post, the [main requirements](airborne-requirements.md) and the link budget, the
   [interior of an airborne radio](airborne-radio-interior.md) with its standards, and an
   [end-to-end model](airborne-end-to-end.md) of a transmission, stage by stage.
2. **Waveforms and modems**: [non-coherent modulation](noncoherent-modulation.md), the [spectra](constant-envelope-spectra.md) of
   constant-envelope signals after a saturated amplifier, [burst synchronisation](burst-synchronization.md) under Doppler, the
   [aeronautical channel](aeronautical-channel.md), and [coding and interleaving](coding-interleaving.md) against blockages.
3. **Antennas and interference**: [antennas on an airframe](airframe-antennas.md) and [co-site interference](cosite-interference.md).
4. **Data links**: the [aeronautical spectrum](aeronautical-spectrum.md), [civil data links](civil-data-links.md) (ACARS, VDL Mode 2,
   CPDLC, ADS-B, HFDL, satcom, LDACS) and [military and UAS data links](military-uas-data-links.md).
5. **Engineering for flight**: [airworthiness and certification](airworthiness-certification.md), and
   [reliability and limitations](reliability-limitations.md).

??? note "The maths: Doppler, coherence time and radio horizon"
    For two platforms closing at speeds $v_1$ and $v_2$, the worst-case Doppler is $f_D = (v_1 + v_2) f_c / c$. A common rule
    for the coherence time of a fading channel is $T_c \approx 0.423 / f_D$ (the time over which the channel's autocorrelation
    stays above one half for Clarke's model); for a single dominant path with a known shift, what matters instead is how fast the
    residual phase rotates after the shift is removed. The radio horizon over a smooth Earth with standard refraction (effective
    radius $kR_E$, $k = 4/3$) is $d \approx \sqrt{2 k R_E h_1} + \sqrt{2 k R_E h_2}$, which gives about $4.12\sqrt{h}$ km for $h$
    in metres; the one-way delay is $d/c$ and the free-space loss $20\log_{10}(4\pi d f_c / c)$ dB.

## Further reading

- E. Haas, "Aeronautical channel modeling," *IEEE Trans. Veh. Technol.*, vol. 51, no. 2, pp. 254–264, 2002.
- D. Stacey, *Aeronautical Radio Communication Systems and Networks*, Wiley, 2008.
- N. Neji, R. de Lacerda, A. Azoulay, T. Letertre and O. Outtier, "Survey on the future aeronautical communication system and its development for continental communications," *IEEE Trans. Veh. Technol.*, vol. 62, no. 1, 2013.
- ITU-R Recommendation P.526, *Propagation by diffraction* (effective Earth radius and line-of-sight geometry); ITU-R P.528, *Propagation curves for aeronautical mobile and radionavigation services*.
- I. Moir, A. Seabridge and M. Jukes, *Military Avionics Systems*, Wiley, 2006; and *Civil Avionics Systems*, 2nd ed., Wiley, 2013.

---

:octicons-arrow-left-24: [Airborne Radios and Data Links](index.md) &nbsp;·&nbsp; [Main Requirements and the Airborne Link Budget](airborne-requirements.md) :octicons-arrow-right-24:
