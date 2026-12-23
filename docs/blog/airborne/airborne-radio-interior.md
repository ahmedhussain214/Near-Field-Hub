---
title: "Inside an Airborne Radio: Blocks, Boxes and Standards"
description: "A tour of an airborne software-defined radio from the antenna to the host bus: lightning protection, filters, T/R switch, amplifiers, synthesiser, converters, FPGA and modem, crypto, BIT, power and chassis, with the standards each block answers to."
---

# Inside an Airborne Radio: Blocks, Boxes and Standards

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 10 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The **block diagram** of a modern airborne radio, block by block (click through the demo)
    - The **receive chain** and its noise-figure cascade: why the loss before the LNA matters most
    - The **physical box**: ATR and ARINC 600 enclosures, cooling, connectors, 28 V power, red/black separation
    - The **standards** that govern each part: DO-160, MIL-STD-461/704/810, ARINC 429/664, MIL-STD-1553, TSOs and MOPS

    **Assumes:** [Main Requirements and the Airborne Link Budget](airborne-requirements.md), [Noise and SNR](../communication/noise-and-snr.md).

---

## 1. The block diagram

A modern airborne radio is usually **software defined**: one radio frequency front end and a reprogrammable digital back end
that hosts several waveforms (voice, a data link, perhaps a satellite mode). Click any block to see what it does and what is
specific to airborne use.

<div class="nf-demo" data-demo="a-interior"></div>

Things to look for:

- **The lightning and ESD protector right at the antenna port.** A blade antenna on the fuselage skin is the first thing a
  lightning strike's induced currents find. Gas-discharge tubes, quarter-wave shorted stubs and transient suppressors clamp the
  surge before it reaches the T/R switch. Commercial aircraft are struck by lightning roughly once a year in service.
- **The power amplifier.** Typically run close to saturation for efficiency, which is the reason airborne waveforms favour
  [constant-envelope modulation](constant-envelope-spectra.md). It is the main heat source in the box.
- **The synthesiser.** Its phase noise, far from the carrier, is what leaks into a neighbouring receiver on the same airframe
  ([co-site interference](cosite-interference.md)); frequency hopping also needs it to settle in microseconds.
- **The red/black boundary.** In military radios the plaintext ("red") side and the encrypted ("black") side are physically and
  electrically separated, with the cryptographic module between them; emanations from the red side are controlled (TEMPEST).
- **The host interfaces.** The radio does not live alone: it is controlled by, and delivers messages to, mission computers and
  displays over **ARINC 429**, **ARINC 664 part 7 (AFDX)** or **MIL-STD-1553B** buses.

## 2. The receive chain: noise figure is decided at the antenna

The weakest signal a receiver can use is set by its **system noise figure**, and the Friis cascade says the first stages dominate.
On an aircraft, the first "stage" is often a long cable: from a blade antenna on the upper fuselage to a radio in the avionics bay
can be 10 to 30 m of coax, plus the lightning protector and a filter.

<div class="nf-demo" data-demo="a-cascade"></div>

Things to try:

- **Defaults (3 dB cable and protector loss, 1.5 dB LNA, 20 dB gain).** System noise figure **6.1 dB**, of which 3 dB is just the
  loss in front of the LNA. Moving the LNA to the antenna would give **4.3 dB**: 1.8 dB of free margin, 23 % more free-space range.
  This is why some installations use **antenna-mounted preamplifiers**, and why integrated antenna-electronics units are popular on
  UAVs and fighters.
- **LNA gain 10 dB.** The mixer and ADC noise now show through: **12.0 dB**. Gain early in the chain must be large enough to bury
  the later stages.
- **Cable loss 1 dB, LNA gain 20 dB.** **4.1 dB**. But a lot of gain in front of the mixer is risky on an aircraft: a co-located
  transmitter a few metres away can drive the LNA into compression. The airborne receiver trades **sensitivity against
  linearity** more sharply than a ground receiver.
- **Bandwidth 20 MHz.** The noise floor rises by 10log(B): sensitivity is always a matter of noise figure and bandwidth together.

## 3. The physical box

| Item | What is used | Why it matters in the air |
|---|---|---|
| **Enclosure** | ARINC 404 ATR or **ARINC 600** modular concept units (civil), standard short/long ATR boxes or VITA 46/48/65 modules (military) | standard rack positions, connectors and cooling interfaces allow replacement on the flight line in minutes |
| **Cooling** | forced air through the rack (ARINC 600 defines airflow per watt), or **conduction** to a cold wall; liquid for high-power systems | air at altitude is thin; losing cooling must not cause a hazard, so radios are derated and monitored |
| **Prime power** | 28 V DC (MIL-STD-704, DO-160 section 16) or 115 V 400 Hz AC | must ride through transients, dropouts (tens to hundreds of ms) and abnormal voltages without resetting or with fast recovery |
| **Connectors and wiring** | ARINC 600 rack connectors, MIL-DTL-38999 circular connectors, shielded twisted pairs | shielding and bonding are part of lightning and HIRF protection |
| **Built-in test (BIT)** | power-up, continuous and initiated tests; fault logs | isolates the failed line-replaceable unit (LRU) so the right box is removed; reduces no-fault-found removals |
| **Software** | waveform software on FPGAs and processors, often in an SCA-style architecture (military) | certified to a design assurance level (DO-178C / DO-254), so changes are expensive |
| **Security** | COMSEC / TRANSEC modules, key fill, zeroise | keys are loaded before flight and erased on demand or tampering |

## 4. The standards map

Every block answers to one or more standards. The main families (details in the
[airworthiness](airworthiness-certification.md) post):

| Area | Civil | Military |
|---|---|---|
| **Radio performance** | RTCA MOPS / EUROCAE MOPS (e.g. DO-186 VHF radio, DO-281 VDL Mode 2, DO-260B 1090ES ADS-B, DO-282 UAT, DO-362 UAS C2 link); TSOs (e.g. TSO-C169a VHF transceivers, TSO-C166b 1090ES) and ETSOs | waveform specifications and STANAGs (e.g. STANAG 5516 / MIL-STD-6016 for Link 16), JTRS / SCA |
| **Spectrum** | ICAO Annex 10 (aeronautical telecommunications), ITU Radio Regulations | national and NATO frequency management, ITU |
| **Environment** | DO-160G (temperature, altitude, vibration, power, lightning, HIRF, RF emissions) | MIL-STD-810H (environment), MIL-STD-461G (EMI/EMC), MIL-STD-464 (system E³, lightning), MIL-STD-704F (power) |
| **Data buses** | ARINC 429, ARINC 664 part 7 (AFDX), ARINC 629 | MIL-STD-1553B, Fibre Channel, Ethernet |
| **Packaging** | ARINC 404A, ARINC 600 | MIL-STD / VITA standards |
| **Software and hardware assurance** | DO-178C, DO-254 | DO-178C / DO-254 increasingly adopted; MIL-HDBK-516C airworthiness criteria |
| **System safety** | ARP4754B (development process), ARP4761A (safety assessment), AC/AMC 25.1309 | MIL-STD-882E (system safety) |

??? note "The maths: Friis noise figure cascade"
    For stages with noise factors $F_i$ (linear) and available gains $G_i$, the system noise factor is
    $$ F = F_1 + \frac{F_2 - 1}{G_1} + \frac{F_3 - 1}{G_1 G_2} + \dots $$
    A passive loss $L$ at room temperature has $F = L$ and $G = 1/L$, so a loss in front of the LNA adds directly to the noise
    figure in dB. The noise floor in bandwidth $B$ is $-174 + 10\log_{10} B + NF$ dBm, and the sensitivity is that floor plus the
    required SNR.

## Further reading

- C. R. Spitzer, U. Ferrell and T. Ferrell (eds.), *Digital Avionics Handbook*, 3rd ed., CRC Press, 2015.
- I. Moir, A. Seabridge and M. Jukes, *Military Avionics Systems*, Wiley, 2006; and *Civil Avionics Systems*, 2nd ed., Wiley, 2013.
- RTCA DO-160G / EUROCAE ED-14G, *Environmental Conditions and Test Procedures for Airborne Equipment*, 2010.
- D. M. Pozar, *Microwave and RF Design of Wireless Systems*, Wiley, 2001 (noise figure cascades, receiver sensitivity).
- ARINC Specification 600, *Air Transport Avionics Equipment Interfaces*; ARINC 429, *Digital Information Transfer System*; ARINC 664 part 7, *Avionics Full-Duplex Switched Ethernet*.
- MIL-STD-1553B, *Aircraft Internal Time Division Command/Response Multiplex Data Bus*; MIL-STD-704F, *Aircraft Electric Power Characteristics*.

---

:octicons-arrow-left-24: [Main Requirements and the Airborne Link Budget](airborne-requirements.md) &nbsp;·&nbsp; [The End-to-End Model of an Airborne Link](airborne-end-to-end.md) :octicons-arrow-right-24:
