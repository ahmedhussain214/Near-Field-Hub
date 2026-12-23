---
title: "Where Airborne Radios Live in the Spectrum"
description: "A map of the radio spectrum around an aircraft, from HF to Ka-band: communication, navigation, surveillance, satellite, military and UAS command-and-control bands, why safety services are protected, and why the L-band around 1 GHz is so crowded."
---

# Where Airborne Radios Live in the Spectrum

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The **aeronautical bands**: HF, VHF COM, VOR/ILS, L-band DME/SSR/ADS-B/Link 16, GNSS, C-band, satcom
    - **Safety-of-life** allocations (AM(R)S, ARNS) and why they are protected
    - The crowded **960–1215 MHz** band: DME, TACAN, SSR, ADS-B, Link 16, UAT, LDACS, UAS C2
    - Implications: co-site planning, certification per band, spectrum pressure

    **Assumes:** [Co-Site Interference: Many Radios, One Airframe](cosite-interference.md).

---

## 1. The map

An aircraft may operate radios in a dozen or more bands at the same time. Click any band for details.

<div class="nf-demo" data-demo="a-bands"></div>

Things to look for:

- **Civil communication** sits at **HF** (2.85 to 22 MHz, voice and HFDL, for oceanic and polar routes) and **VHF** (117.975 to
  137 MHz, AM voice in 25 kHz or 8.33 kHz channels, plus ACARS and VDL Mode 2). VHF voice has hardly changed in decades because
  every aircraft and controller must be able to talk to every other.
- **Navigation** spreads from VOR/ILS at VHF to DME/TACAN at L-band, GNSS around 1.2 and 1.6 GHz, the radar altimeter at 4.2 to
  4.4 GHz and the weather radar at X-band.
- **Surveillance**: secondary radar interrogations at **1030 MHz**, replies and **ADS-B 1090ES** at **1090 MHz**, **UAT** at
  **978 MHz**.
- **Military**: VHF combat-net radios (30 to 88 MHz), UHF air-ground (225 to 400 MHz, HAVE QUICK, SATURN, UHF satcom), **Link 16**
  hopping across 969 to 1206 MHz around the 1030/1090 notches, wideband **CDL** at Ku-band.
- **UAS command and control** has allocations in the L-band (AM(R)S, 960 to 1164 MHz) and the C-band (5030 to 5091 MHz).
- **The L-band around 1 GHz** is the most crowded piece of aeronautical spectrum on the chart: DME, TACAN, SSR, ADS-B, UAT, Link 16,
  LDACS and UAS C2 all live there. That is why co-site suppression and careful frequency planning matter so much.

## 2. Safety services and protection

The ITU Radio Regulations allocate bands to the **aeronautical mobile (route) service, AM(R)S** (communications relating to the
safety and regularity of flight) and the **aeronautical radionavigation service, ARNS**. These are **safety-of-life** services:
other users must not interfere with them, and new systems sharing a band (such as LDACS between DME channels) must show
compatibility with what is already there. ICAO Annex 10 then specifies how the systems in those bands work, so any aircraft can
fly anywhere.

Two consequences for designers:

- **Spectrum is scarce and slow to change.** A new aeronautical system takes one or two World Radiocommunication Conferences
  (a decade or more) to secure spectrum, and then must coexist with legacy users for decades more.
- **Each band has its own certification**: a radio in a safety band must meet the minimum operational performance standards
  for that service (spectral masks, receiver selectivity, susceptibility to the neighbours).

??? note "Band edges in the chart"
    The chart shows approximate band edges on a logarithmic frequency axis (2 MHz to 40 GHz). Exact allocations differ by ITU
    region and country, and military allocations vary by nation; the ICAO spectrum handbook and national tables of frequency
    allocations are the authoritative sources.

## Further reading

- ICAO Doc 9718, *Handbook on Radio Frequency Spectrum Requirements for Civil Aviation*.
- ITU Radio Regulations (Article 5, Table of Frequency Allocations); ITU-R M.2171, *Characteristics of unmanned aircraft systems and spectrum requirements*.
- ICAO Annex 10, *Aeronautical Telecommunications*, Volume III (communication systems) and Volume IV (surveillance radar and collision avoidance systems).
- D. Stacey, *Aeronautical Radio Communication Systems and Networks*, Wiley, 2008.

---

:octicons-arrow-left-24: [Co-Site Interference: Many Radios, One Airframe](cosite-interference.md) &nbsp;·&nbsp; [Civil Aeronautical Data Links: ACARS to ADS-B and LDACS](civil-data-links.md) :octicons-arrow-right-24:
