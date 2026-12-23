---
title: "Airworthiness: How an Airborne Radio Is Certified"
description: "What it takes for a radio to be allowed on an aircraft: failure-condition classification and probability targets, design assurance levels, DO-178C software and DO-254 hardware, ARP4754B and ARP4761A, DO-160G environmental qualification, HIRF and lightning, TSOs, installation approval, security, and the military equivalents."
---

# Airworthiness: How an Airborne Radio Is Certified

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 10 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - **Safety first**: failure conditions, probability targets per flight hour, and the design assurance level (DAL)
    - **Redundancy and common cause**: why two radios are not automatically 100 times safer
    - The certification documents: **ARP4754B/ARP4761A, DO-178C, DO-254, DO-160G, TSOs**, security (DO-326A)
    - **Military airworthiness**: MIL-HDBK-516C, MIL-STD-810H, 461G, 464C, 704F

    **Assumes:** [Military and UAS Data Links: Latency, Range and Robustness](military-uas-data-links.md).

---

## 1. From hazard to requirement

Certification starts not with the radio but with the question **"what happens if this function is lost or misbehaves?"** A
**functional hazard assessment** classifies each failure condition by its effect on the aircraft and occupants. For large
aeroplanes (FAA AC 25.1309-1B, EASA AMC 25.1309):

| Classification | Effect | Allowed average probability per flight hour | Development assurance level |
|---|---|---|---|
| **Catastrophic** | prevents continued safe flight and landing | extremely improbable, ≤ 10⁻⁹ | A |
| **Hazardous** | large reduction in safety margins, serious injuries | extremely remote, ≤ 10⁻⁷ | B |
| **Major** | significant reduction in margins, crew workload up | remote, ≤ 10⁻⁵ | C |
| **Minor** | slight reduction in margins | probable, ≤ 10⁻³ | D |
| **No safety effect** | none | no requirement | E |

Loss of **all** communication with ATC, or **misleading** data (a wrong clearance shown as valid), can be major or hazardous
depending on the phase of flight and the backup available. This classification then drives two things: the **architecture** (how
many radios, how independent) and the **rigour** of development (the DAL).

<div class="nf-demo" data-demo="a-dal"></div>

Things to try:

- **Defaults (major, MTBF 5000 h, 2 radios, common-cause fraction 2 %).** Probability of losing the function **4.1 × 10⁻⁶** per
  flight hour: meets the 10⁻⁵ target. With one radio it would be **2 × 10⁻⁴**: one radio cannot meet a major failure condition.
- **Catastrophic with three radios.** About **4 × 10⁻⁶**, far from 10⁻⁹: the common-cause failures (a shared power bus, antenna,
  software error) set a floor that no number of boxes removes.
- **Catastrophic, three radios, β = 0.** **7 × 10⁻¹¹**: only truly **independent** channels (separate power, wiring routes,
  antennas, sometimes dissimilar designs) reach catastrophic-level targets. Proving that independence is the job of the
  **common-cause analysis** (zonal safety analysis, particular risks such as engine rotor burst or fire, common-mode analysis).

## 2. The document stack

| Document | What it governs | What it means for a radio |
|---|---|---|
| **SAE ARP4754B** | aircraft and system development process, assigning functional and item DALs | requirements traced from aircraft functions to the radio |
| **SAE ARP4761A** | safety assessment methods: FHA, PSSA, SSA, fault trees, FMEA, common-cause analysis | the numbers in the demo, done properly |
| **RTCA DO-178C** (ED-12C) | software life-cycle and objectives by level (A: 71 objectives, B: 69, C: 62, D: 26) | waveform and control software: requirements-based testing, structural coverage (MC/DC at level A) |
| **RTCA DO-254** (ED-80) | complex electronic hardware (FPGAs, ASICs) by DAL | the modem FPGA is designed and verified like software |
| **RTCA DO-160G** (ED-14G) | environmental and EMC qualification test procedures | categories tested: temperature, altitude, vibration, power input, RF susceptibility and emission, lightning, ESD... |
| **AC 20-158A, AC 20-136B** | HIRF and lightning protection of the installed system | shielding, bonding, transient protection at the antenna and power ports |
| **MOPS and TSOs** | minimum performance of a specific radio type | e.g. DO-186 and TSO-C169a for VHF transceivers, DO-260B and TSO-C166b for 1090ES |
| **DO-326A / DO-356A** (ED-202A / ED-203A) | airworthiness security: protection against intentional unauthorised electronic interaction | data links are an attack surface; security risk assessment |

The **TSO authorisation** says the radio meets its minimum standard; it does not allow installation. Installation on an aircraft
type needs a **type certificate** or **supplemental type certificate (STC)** that shows the installed system works and is safe:
antennas, wiring, EMC with everything else on board, cooling, power, crew interface and failure behaviour.

## 3. DO-160G at a glance

DO-160G defines the environment an airborne item must survive, by **categories** chosen for where it is installed:

| Sections | Conditions |
|---|---|
| 4, 5, 6 | temperature, altitude, decompression, temperature variation, humidity |
| 7, 8 | operational shock and crash safety, vibration |
| 9 to 14 | explosive atmosphere, waterproofness, fluids, sand and dust, fungus, salt fog |
| 15 | magnetic effect (compass safe distance) |
| 16, 17 | power input (normal and abnormal voltages, interruptions), voltage spikes |
| 18, 19 | audio-frequency conducted susceptibility, induced signal susceptibility |
| 20, 21 | radio-frequency susceptibility (including HIRF levels), emission of radio-frequency energy |
| 22, 23 | lightning-induced transient susceptibility, lightning direct effects |
| 24, 25, 26 | icing, electrostatic discharge, fire and flammability |

## 4. Military airworthiness

Military aircraft follow a parallel path: **MIL-HDBK-516C** lists airworthiness certification criteria, **MIL-STD-882E** governs
system safety, **MIL-STD-810H** the environment, **MIL-STD-461G** equipment EMI, **MIL-STD-464C** system-level electromagnetic
environmental effects (including lightning and HIRF), **MIL-STD-704F** electric power. Military programmes increasingly adopt
DO-178C and DO-254 for software and hardware assurance, especially for aircraft that also fly in civil airspace. Cryptographic
equipment has its own security certification by national authorities.

## 5. Why certification shapes radio design

- **Changes are expensive**: a software change in a certified radio repeats verification at its DAL. Hence conservative designs,
  long-lived waveforms and partitioned software (so a change in one part does not re-open the others).
- **Simplicity is safety**: simple, deterministic, analysable designs certify more easily than clever adaptive ones.
- **Independence costs weight**: two radios, two antennas, two power feeds, separate wiring routes.
- **Evidence, not just function**: the deliverable is a radio plus the evidence that it meets every requirement.

??? note "The maths: probability of losing a redundant function"
    With $n$ identical, independent units of failure rate $\lambda = 1/\text{MTBF}$ and a flight of duration $T$, the probability
    that all fail during the flight is $(1 - e^{-\lambda T})^n \approx (\lambda T)^n$; divided by $T$ it gives an average per flight
    hour. A **beta-factor** model splits the rate into an independent part $(1-\beta)\lambda$ and a common-cause part
    $\beta\lambda$ that fails all units together, giving
    $$ P_{fh} \approx \frac{\big((1-\beta)\lambda T\big)^n}{T} + \beta\lambda, $$
    so for $n \ge 2$ the floor $\beta\lambda$ usually dominates. Real assessments use fault trees, exposure times between checks
    (latent failures), and the specific architecture.

## Further reading

- SAE ARP4754B, *Guidelines for Development of Civil Aircraft and Systems*, 2023; SAE ARP4761A, *Guidelines for Conducting the Safety Assessment Process on Civil Aircraft, Systems, and Equipment*, 2023.
- FAA AC 25.1309-1B, *System Design and Analysis*, 2024; EASA CS-25 and AMC 25.1309.
- RTCA DO-178C / EUROCAE ED-12C, *Software Considerations in Airborne Systems and Equipment Certification*, 2011.
- RTCA DO-254 / EUROCAE ED-80, *Design Assurance Guidance for Airborne Electronic Hardware*, 2000.
- RTCA DO-160G / EUROCAE ED-14G, *Environmental Conditions and Test Procedures for Airborne Equipment*, 2010.
- FAA AC 20-158A (HIRF) and AC 20-136B (lightning protection of aircraft electrical and electronic systems).
- RTCA DO-326A / EUROCAE ED-202A, *Airworthiness Security Process Specification*.
- MIL-HDBK-516C, *Airworthiness Certification Criteria*, 2014; MIL-STD-882E, *System Safety*, 2012; MIL-STD-810H, *Environmental Engineering Considerations and Laboratory Tests*, 2019; MIL-STD-461G and MIL-STD-464C.
- C. R. Spitzer, U. Ferrell and T. Ferrell (eds.), *Digital Avionics Handbook*, 3rd ed., CRC Press, 2015.

---

:octicons-arrow-left-24: [Military and UAS Data Links: Latency, Range and Robustness](military-uas-data-links.md) &nbsp;·&nbsp; [Reliability, Maintenance and the Limitations of Airborne Radios](reliability-limitations.md) :octicons-arrow-right-24:
