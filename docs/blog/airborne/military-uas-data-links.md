---
title: "Military and UAS Data Links: Latency, Range and Robustness"
description: "The data links of military aircraft and drones: Link 16, Link 11 and Link 22, JREAP, IP networking links, low-probability-of-intercept directional links, wideband sensor links (CDL), and UAS command-and-control. How architecture decides latency, with an interactive latency budget."
---

# Military and UAS Data Links: Latency, Range and Robustness

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 8 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The **military data link family**: Link 11, Link 16, Link 22, JREAP, SADL, IP links, directional LPI links
    - **Wideband sensor downlinks** (CDL) and why they need directional antennas
    - **UAS command and control**: line of sight and satellite, DO-362, lost-link behaviour
    - **Latency budgets**: access wait, interleaving, propagation, relays, networks, retransmissions

    **Assumes:** [How an Aircraft Tactical Data Link Network Is Designed](../tactical-links/tactical-data-links.md), [Link 16: TDMA, CCSK and 77 000 Hops per Second](../tactical-links/link-16.md), [Civil Aeronautical Data Links: ACARS to ADS-B and LDACS](civil-data-links.md).

---

## 1. A family of links

Military aircraft carry several data links, each optimised for a different job:

| Link | Band and medium | Throughput | Role |
|---|---|---|---|
| **Link 11** (TADIL A, STANAG 5511) | HF, UHF | 1364 / 2250 b/s, polled | legacy naval and air picture |
| **Link 16** (TADIL J, STANAG 5516, MIL-STD-6016) | L-band 969–1206 MHz, LOS, TDMA, hopped | 28.8 to 115.2 kb/s per net, many nets | joint air picture, control, weapons coordination |
| **Link 22** (STANAG 5522) | HF and UHF, TDMA | low kb/s | beyond-line-of-sight successor to Link 11 |
| **JREAP** (MIL-STD-3011) | satellite, IP, serial | bearer-dependent | carries J-series beyond line of sight |
| **SADL** | UHF (EPLRS-based) | modest | situational awareness for close air support |
| **IP data links** (e.g. TTNT) | L-band | Mb/s-class, ad hoc | high-rate networking among aircraft |
| **Directional LPI links** (e.g. MADL, IFDL) | higher bands, narrow beams | high | communication among stealth aircraft without revealing them |
| **CDL** (STANAG 7085) | Ku- and X-band, LOS, directional | up to 274 Mb/s down, 200 kb/s up (common rates) | imagery and sensor data from ISR aircraft and UAVs |

Two design philosophies coexist: **formatted, deterministic, robust links** (Link 16) that every platform understands and that work
under jamming, and **high-rate IP links** that carry whatever the applications need but are harder to make robust and
interoperable. Gateways translate between them.

## 2. UAS command and control

For a remotely piloted aircraft, the radio link **is** the cockpit. The **command-and-control (C2) link**, also called control and
non-payload communications (CNPC), carries flight commands up and telemetry down; payload data (video, sensor) usually travel on a
separate, wideband link. Requirements resemble those of a safety-critical avionics function: bounded latency, high availability,
integrity, security, and a defined **lost-link procedure** (the aircraft flies a pre-programmed route home or to a safe area when
the link fails for longer than a set time).

- **Line of sight**: terrestrial C2 links in the L-band (960–1164 MHz) and C-band (5030–5091 MHz), specified for civil use by
  **RTCA DO-362A**. Ground stations and handover between them extend coverage.
- **Beyond line of sight**: satellite C2 through L-, Ku- or Ka-band satcom, with higher latency.
- **Measurements** of air-to-ground channels for UAS (NASA-sponsored campaigns over water, hills, mountains, suburban and urban
  terrain) underpin the link margins.

## 3. Latency is an architecture choice

How long does a message take to get from one platform to another? Rarely the speed of light.

<div class="nf-demo" data-demo="a-lat"></div>

Things to try:

- **Defaults (TDMA own-slot interval 1.5 s, 20 ms interleaver, 300 km).** Direct line-of-sight TDMA: **789 ms**, almost all of it
  waiting for the platform's next own slot. A GEO satellite path: **490 ms**, of which 240 ms is up-and-down propagation; LEO:
  **400 ms**; HF with retransmissions: **6.9 s**.
- **Reporting interval 12 s.** The TDMA path grows to **6 s**: in a TDMA network, **latency is set by the network plan** (how
  often each platform owns a slot), not by the physics. Fighters engaged in combat get frequent slots; a tanker reporting its
  position does not need them.
- **Interval 0.5 s with a 200 ms interleaver.** About **470 ms**: deep interleaving adds directly to the latency.

Requirements decide the architecture: weapons coordination and air-to-air situational awareness need **sub-second, deterministic**
delivery (line-of-sight TDMA, short interleavers); UAS C2 needs **bounded latency and continuity** (line of sight where possible,
satellite as backup); airline operational messages tolerate seconds to minutes (HF, VDL Mode 2, satcom).

??? note "The maths: one-way latency budget"
    For TDMA with own slots every $T_r$ seconds, a message ready at a random time waits on average $T_r/2$ (worst case $T_r$).
    Add interleaving and framing ($T_{ilv}$ at the transmitter, the same at the receiver), propagation $d/c$ per hop, relay
    queueing (a second access wait at the relay), processing, ground network delays for satellite paths (GEO: about $2 \times
    36\,000$ km $/c \approx 240$ ms up and down), and retransmissions for ARQ links: expected latency
    $\approx T_{tx}(1 + p + p^2 + \dots) = T_{tx}/(1-p)$ for a per-attempt failure probability $p$, plus the waiting between
    attempts.

## Further reading

- Northrop Grumman, *Understanding Voice and Data Link Networking*, Northrop Grumman Mission Systems, 2014.
- MIL-STD-6016, *Tactical Data Link (TDL) J Message Standard*; STANAG 5516 (Link 16), STANAG 5511 (Link 11), STANAG 5522 (Link 22); MIL-STD-3011 (JREAP).
- STANAG 7085, *Interoperable Data Links for Imaging Systems* (Common Data Link); STANAG 4586, *Standard Interfaces of UAV Control System (UCS) for NATO UAV Interoperability*.
- RTCA DO-362A, *Command and Control (C2) Data Link Minimum Operational Performance Standards (Terrestrial)*, 2020.
- D. W. Matolak and R. Sun, "Air-ground channel characterization for unmanned aircraft systems, Part I: methods, measurements, and models for over-water settings," *IEEE Trans. Veh. Technol.*, vol. 66, no. 1, 2017.
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.

---

:octicons-arrow-left-24: [Civil Aeronautical Data Links: ACARS to ADS-B and LDACS](civil-data-links.md) &nbsp;·&nbsp; [Airworthiness: How an Airborne Radio Is Certified](airworthiness-certification.md) :octicons-arrow-right-24:
