---
title: "Designing Radios for Fast-Moving Aircraft"
description: "What changes when both ends of a link move at hundreds of metres per second: Doppler shifts of kilohertz, Doppler rates during manoeuvres, two-ray fading over sea and ground, airframe shadowing, and the design choices that answer them."
---

# Designing Radios for Fast-Moving Aircraft

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - **Doppler** and **Doppler rate**: kilohertz shifts and how fast they change in a turn
    - **Channel estimation** with pilots: how often you must sample a rotating channel
    - **Two-ray fading** between aircraft and ground or sea, and airframe shadowing
    - The designer's toolbox: **non-coherent modulation, short bursts, pre-correction, diversity, hopping**

    **Assumes:** [How an Aircraft Tactical Data Link Network Is Designed](tactical-data-links.md), [Doppler and Coherence Time](../communication/doppler-coherence-time.md).

---

## 1. The air-to-air channel is a rotating phasor

Between two aircraft in clear air, the channel is mostly a **single line-of-sight path** (plus, at low altitude, a reflection
from the ground or sea). Little scattering means little delay spread, but the motion is extreme: two fighters closing at Mach 0.8
each see a Doppler shift of 1.8 kHz at L-band, and a manoeuvre changes it by about a hundred hertz per second. The received
signal is a phasor turning at the Doppler frequency, whose rate drifts as the geometry changes.

<div class="nf-demo" data-demo="t-air"></div>

Things to try:

- **Defaults (1.1 GHz, 250 m/s each, head-on, 100 ksym/s).** Doppler 1.83 kHz, 108 Hz/s at 3 g; the phase turns 6.6° per
  symbol, so one pilot every 16 symbols (106° between pilots) tracks it: no symbol errors at 15 dB.
- **10 ksym/s.** The phase now turns 66° per symbol and the same pilot spacing aliases: the estimate rotates the wrong way and the
  symbols smear around the circle (symbol error rate about 0.8). A pilot every other symbol brings it down to about 4 × 10⁻³ at
  50 % overhead. Or...
- **...pre-correction from navigation data.** Each aircraft knows its own velocity and the other's reported position and velocity
  (from the data link itself); removing 95 % of the predicted shift leaves 92 Hz and the 10 ksym/s link is error-free again with one pilot in 16.
- **15 GHz, Mach 2 head-on.** A 70 kHz shift: with no pre-correction at 100 ksym/s the shift exceeds a quarter of the symbol
  rate and no pilot pattern can follow it.
- **Tail chase.** No Doppler, but the manoeuvre term remains: a frequency-tracking loop must follow a *changing* shift.

## 2. Ground and sea reflections

Close to the surface, a reflected ray interferes with the direct one. As the aircraft flies, the two drift in and out of
phase, and the signal fades periodically.

<div class="nf-demo" data-demo="t-tworay"></div>

- **300 MHz, 20 m mast, aircraft at 6 km.** The last null sits at 240 km and the break point (where the 1/d⁴ regime would begin)
  at 480 km, beyond the 338 km horizon: the whole line-of-sight range is in the lobing region, with dozens of deep nulls closer in.
- **Calm sea versus rough terrain.** Smooth water reflects almost perfectly and gives deep nulls; rough ground scatters the
  reflection and fills them in.

## 3. The designer's toolbox

| Problem | Typical answers |
|---|---|
| Large, changing Doppler | Doppler **pre-correction** from navigation data; wide pull-in **frequency-locked loops**; **high symbol rates** so the phase barely moves within a burst |
| Fast phase rotation | **non-coherent** or differential modulation (MSK, FSK, DPSK, CCSK) that needs no absolute phase; short **bursts** each with its own preamble |
| Pilot-based estimation | pilot spacing well below 1/(2·fD·Ts) symbols; estimation and interpolation filters matched to the Doppler; decision-directed tracking between pilots |
| Two-ray and multipath fades | **antennas on top and bottom** of the fuselage with selection or combining; interleaving and coding over time; **frequency hopping** moves the null pattern on every hop |
| Airframe shadowing in manoeuvres | antenna diversity, switching by attitude, links that tolerate dropouts (TDMA slots, ARQ) |
| Long, changing range | **TDMA guard times** sized for the maximum range; timing advance from known positions; power control |
| Hostile spectrum | spread spectrum, hopping, low duty cycle, directional antennas, encryption of the waveform itself (TRANSEC) |
| Size, weight, power, cooling | constant-envelope modulation (efficient saturated amplifiers), software-defined radios hosting several waveforms |

This is why so many airborne waveforms look alike: **constant envelope** (MSK or FSK), **non-coherent or burst-coherent
detection**, **TDMA with generous guards**, **coding and interleaving across hops**, and Doppler handled by pre-correction and
tracking rather than by dense pilots.

??? note "The maths: Doppler, Doppler rate and pilot spacing"
    The Doppler shift is $f_D = v_r f_c / c$ for radial speed $v_r$ (the sum of the closing components of both velocities); a
    radial acceleration $a$ gives a Doppler rate $\dot f_D = a f_c/c$, i.e. a quadratic phase $\pi \dot f_D t^2$. Sampling the
    channel with pilots every $N_p$ symbols of duration $T_s$ requires $N_p T_s < 1/(2 f_D)$ (Nyquist) for the residual
    rotation; practical designs use several times denser pilots, or remove $f_D$ first. For the flat-Earth two-ray model with
    heights $h_1, h_2$ and reflection coefficient $\Gamma$, the path difference is $\approx 2h_1h_2/d$, the phase difference
    $\Delta\phi = 4\pi h_1 h_2/(\lambda d)$, and the gain $(\lambda/4\pi d)^2|1 + \Gamma e^{j\Delta\phi}|^2$; the last null is at
    $d = 2h_1h_2/\lambda$ and beyond $4h_1h_2/\lambda$ the gain falls as $1/d^4$.

!!! info "Go deeper"
    The [Airborne Radios and Data Links](../airborne/index.md) series covers airborne radio design in full: the radio's interior
    and standards, an end-to-end model, waveforms and spectra, antennas, co-site interference, data links, airworthiness and reliability.

## Further reading

- E. Haas, "Aeronautical channel modeling," *IEEE Trans. Veh. Technol.*, vol. 51, no. 2, 2002.
- D. W. Matolak and R. Sun, "Air-ground channel characterization for unmanned aircraft systems, Part I: methods, measurements, and models for over-water settings," *IEEE Trans. Veh. Technol.*, vol. 66, no. 1, 2017.
- T. S. Rappaport, *Wireless Communications: Principles and Practice*, 2nd ed., Prentice Hall, 2002.
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.

---

:octicons-arrow-left-24: [MANETs: Networks Without Infrastructure](manet.md)
