---
title: "Reliability, Maintenance and the Limitations of Airborne Radios"
description: "How reliable airborne radios are and what drives it (temperature, vibration, power, connectors), mission reliability versus fleet removals, built-in test and no-fault-found, obsolescence; and an honest list of the limitations of airborne radios and data links today."
---

# Reliability, Maintenance and the Limitations of Airborne Radios

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 8 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - **Failure rates and temperature**: Arrhenius acceleration, derating, cooling
    - **Mission reliability** with redundancy versus **fleet removals** and spares
    - **BIT, no-fault-found, MEL dispatch** and **obsolescence** over 30-year service lives
    - **Limitations** of airborne radios and data links: horizon, capacity, latency, security, spectrum, SWaP, certification inertia

    **Assumes:** [Airworthiness: How an Airborne Radio Is Certified](airworthiness-certification.md).

---

## 1. What breaks, and why heat matters most

Avionics fail mostly through **temperature** (semiconductor wear-out, solder-joint fatigue under thermal cycling), **vibration**
(cracked joints, connector fretting), **moisture and contamination**, **power transients** and **handling**. Of these, temperature
is the easiest lever and the most often abused: a radio that loses its cooling air in a closed equipment bay can see its failure
rate multiply several times.

<div class="nf-demo" data-demo="a-rel"></div>

Things to try:

- **Defaults (MTBF 8000 h at 40 °C, 6 h mission, two radios with one needed, 50 aircraft flying 600 h a year).** Mission success is
  essentially certain, and the fleet removes about **8** radios a year.
- **70 °C.** The failure rate rises **9.7 times** (Arrhenius with 0.7 eV): effective MTBF **830 h**, about **72 removals** a year.
  The mission still succeeds (redundancy), but the maintenance bill explodes.
- **90 °C, single radio.** **36 times** the failure rate; a 6 h mission now succeeds only **97.4 %** of the time and the fleet
  removes about **133** radios a year.
- **40 °C, single radio, 24 h mission** (a long ISR or UAS sortie). **99.7 %**: long missions push towards redundancy even for
  reliable equipment.

**Prediction versus reality.** MTBF predictions from handbooks (MIL-HDBK-217F, FIDES, Telcordia) are useful for comparing designs
but often differ from field data by large factors. Airlines track **MTBUR** (mean time between unscheduled removals), which
includes removals of good units.

## 2. Built-in test, no-fault-found and dispatch

- **Built-in test (BIT)** runs at power-up, continuously and on demand; it should isolate the failed line-replaceable unit (LRU)
  so the right box is removed. When BIT is poor, technicians remove several boxes to fix one fault, and many removed units test
  fine in the shop: **no fault found (NFF)** rates of 30 to 50 % are not unusual for avionics, a large hidden cost.
- **Dispatch**: the **minimum equipment list (MEL)** says whether an aircraft may depart with an item inoperative (e.g. one of two
  VHF radios) and for how long. Redundancy therefore buys **availability** as well as safety.
- **Maintenance programme**: scheduled checks catch **latent failures** (a backup radio that failed silently), whose exposure
  time enters the safety analysis.

## 3. Obsolescence

An aircraft type may fly for 30 to 50 years; electronic components become obsolete in 5 to 10. Programmes manage **diminishing
manufacturing sources** with lifetime buys, form-fit-function redesigns and modular open architectures. Because certified
software and hardware are expensive to change, obsolescence often drives radio upgrades more than new capability does.

## 4. Limitations of airborne radios and data links

| Limitation | Why | What is done about it |
|---|---|---|
| **Line-of-sight horizon** | VHF and above do not bend around the Earth; a few hundred km at best | HF (slow), satellites (latency, cost), airborne relays, space-based ADS-B |
| **Capacity** | narrow channels (25 and 8.33 kHz), shared CSMA or TDMA, crowded 1090 MHz | 8.33 kHz spacing, VDL Mode 2, LDACS, satcom, multiple nets |
| **Latency** | TDMA access waits, interleaving, satellites, ARQ | network planning, short interleavers, LOS paths for time-critical traffic |
| **Doppler and dynamics** | fast platforms, manoeuvres | non-coherent waveforms, burst synchronisation, pre-correction |
| **Airframe shadowing** | the aircraft blocks its own antennas | top/bottom diversity, interleaving, repetition |
| **Co-site interference** | many radios in a few metres | isolation, filters, blanking, frequency planning |
| **Security** | legacy civil links unencrypted and unauthenticated; jamming and spoofing | authentication in new links, cross-checks, COMSEC/TRANSEC in military links |
| **GNSS dependence** | network time and navigation-aided Doppler correction often come from GPS | holdover oscillators, network time references independent of GNSS |
| **Spectrum** | aviation bands are scarce and contested by other services | sharing studies, new allocations at WRCs |
| **SWaP and cooling** | every kilogram and watt costs | constant-envelope waveforms, efficient amplifiers, integrated SDRs |
| **Certification inertia** | changes require re-verification at the DAL | partitioned architectures, careful upgrade planning |
| **Interoperability and legacy** | every aircraft must talk to every controller and partner | slow evolution, gateways, mandated standards |

## 5. Where this leaves the designer

An airborne radio is a compromise between **physics** (Doppler, horizon, shadowing, the channel), **the platform** (power,
cooling, weight, antenna positions, co-located radios), **safety and certification** (DAL, independence, evidence) and **the
system** it serves (latency, capacity, interoperability, security). The rest of this series showed each of those in turn; the
[first post](airborne-vs-ground.md) is the place to restart with the whole picture in mind.

??? note "The maths: Arrhenius acceleration and redundancy"
    The temperature acceleration factor between a reference temperature $T_0$ and $T$ (in kelvin) is
    $A = \exp\big[\tfrac{E_a}{k}\big(\tfrac{1}{T_0} - \tfrac{1}{T}\big)\big]$ with activation energy $E_a$ (0.7 eV here) and
    Boltzmann's constant $k = 8.617 \times 10^{-5}$ eV/K. With failure rate $\lambda$ and mission time $t$, a single unit survives
    with $R = e^{-\lambda t}$; one-out-of-two with $1 - (1-R)^2$; two-out-of-three with $3R^2 - 2R^3$. Expected fleet removals per
    year are (number of installed units) × (flight hours per year) × $\lambda$, before no-fault-found removals are added.

## Further reading

- P. O'Connor and A. Kleyner, *Practical Reliability Engineering*, 5th ed., Wiley, 2012.
- MIL-HDBK-217F, *Reliability Prediction of Electronic Equipment* (Notice 2, 1995); FIDES Guide 2009, *Reliability Methodology for Electronic Systems*.
- JEDEC JEP122, *Failure Mechanisms and Models for Semiconductor Devices* (activation energies, Arrhenius acceleration).
- C. R. Spitzer, U. Ferrell and T. Ferrell (eds.), *Digital Avionics Handbook*, 3rd ed., CRC Press, 2015.
- I. Moir, A. Seabridge and M. Jukes, *Civil Avionics Systems*, 2nd ed., Wiley, 2013.

---

:octicons-arrow-left-24: [Airworthiness: How an Airborne Radio Is Certified](airworthiness-certification.md)
