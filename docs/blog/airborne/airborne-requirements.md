---
title: "Main Requirements and the Airborne Link Budget"
description: "What an airborne radio must deliver (range, rate, latency, integrity, continuity, availability, security, SWaP, environment) and how the link budget decides whether range is limited by power or by the horizon."
---

# Main Requirements and the Airborne Link Budget

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 8 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The **requirements** that drive an airborne radio, civil and military, and how they are quantified
    - **RCP**: the required communication performance in latency, continuity, availability and integrity
    - The **link budget** of an air-to-ground link, and when the **radio horizon**, not power, limits range
    - Why **rate and range trade** against each other, and what altitude, relays and satellites buy

    **Assumes:** [What Makes an Airborne Radio Different](airborne-vs-ground.md), [Path Loss and the Link Budget](../communication/path-loss-link-budget.md).

---

## 1. What must the radio do?

Requirements for an airborne radio come from three directions at once: the **operational need** (what information, how far, how
fast), the **platform** (what it can carry, power and cool) and the **regulator** (what is safe and what spectrum it may use).

| Requirement | Typical expression | Civil example | Military example |
|---|---|---|---|
| **Coverage / range** | line-of-sight range at altitude, or beyond line of sight via HF or satellite | ATC voice to 200 NM at cruise | 300 NM air-to-air data link |
| **Data rate** | net throughput per user, per net | 31.5 kb/s shared (VDL Mode 2) | 28.8 to 115 kb/s per Link 16 net; Mb/s for sensor links |
| **Latency** | 95 % transaction time | CPDLC message round trip in tens of seconds | track updates within seconds; weapons messages sub-second |
| **Integrity** | rate of undetected corrupted messages | 10⁻⁵ per flight hour (RCP 240) | message authentication and CRC |
| **Continuity** | probability the service is not interrupted during a transaction | 0.999 for ATC data link (RCP 240) | link loss tolerated only for seconds |
| **Availability** | fraction of time the service is usable | 0.999 to 0.9999 | mission-dependent, redundancy |
| **Security** | confidentiality, authentication, anti-jam, low probability of intercept | message authentication (emerging) | encryption (COMSEC), hopping and spreading (TRANSEC) |
| **SWaP** | kg, litres, W, heat load | standard ARINC 600 box sizes | conformal, conduction-cooled modules |
| **Environment and EMC** | DO-160 / MIL-STD-810 / MIL-STD-461 categories | category per installation zone | category per platform |
| **Safety** | failure condition classification → probability target and DAL | loss of all VHF voice: major or worse | per mission and platform |

Civil aviation packages latency, continuity, availability and integrity as **Required Communication Performance (RCP)**. For
example, RCP 240 (used for reduced oceanic separation with CPDLC) asks that 95 % of transactions complete within 210 s and 99.9 %
within 240 s, with matching availability and integrity figures. The radio is one link in that chain; the ground
network, the controller and the crew use the rest of the budget.

## 2. The link budget

The basic question: at what range does the received signal still deliver the required error rate? Work it in decibels.

<div class="nf-demo" data-demo="a-budget"></div>

Things to try:

- **Defaults (1.1 GHz, 50 W, 100 kb/s, non-coherent FSK, 5 dB coding gain, 6 dB fade margin, 6 km altitude).** The power budget
  would close to **724 km**, but the radio horizon to a 10 m ground mast is **332 km**. The link is **horizon-limited**: more power
  buys nothing; only altitude, a relay or a satellite extends the reach.
- **Altitude 1 km.** The horizon shrinks to **143 km**; at **15 km** it grows to **518 km**. For an airborne link, altitude is the
  cheapest range extender there is.
- **10 Mb/s.** Each factor of 10 in rate costs 10 dB: now the power budget closes only to **72 km**, well inside the horizon.
  Wideband sensor links therefore use directional antennas with high gain, not more transmitter power.
- **100 kb/s with 32-ary orthogonal signalling** (the Link 16 style). The required Eb/N0 falls by 6 dB and the power-limited range
  exceeds 1000 km: again the horizon decides.
- **15 GHz with omnidirectional antennas.** The same 50 W closes to only **54 km**: free-space loss grows as f², and at Ku-band the
  aircraft needs a steerable dish or array to make up the 20 dB.

## 3. Reading the budget like a designer

The budget is a sum of terms, each a design lever with a cost:

- **Transmit power**: doubling costs heat, prime power, weight, and makes co-site interference worse; typical airborne radios
  sit between 5 W (VHF voice) and a few hundred watts (HF, Link 16 high-power).
- **Antenna gain**: airborne antennas are mostly **blades** with roughly 0 dBi and omnidirectional coverage, because the
  aircraft turns. Gain means a steered aperture: dishes and arrays for satcom and sensor links.
- **Losses**: cable runs of 5 to 30 m from the antenna to the avionics bay, radomes, lightning protection; a few dB each, the
  reason for antenna-mounted amplifiers (see the [radio interior](airborne-radio-interior.md)).
- **Receiver noise figure**: 3 to 8 dB system noise figure after those losses.
- **Required Eb/N0**: set by the modulation and detector: this is where the choice between [coherent and non-coherent
  detection](noncoherent-modulation.md) shows up in kilometres.
- **Coding gain**: 3 to 8 dB for practical codes.
- **Fade margin**: the allowance for airframe shadowing, multipath nulls and interference; 3 to 20 dB depending on how hostile
  the environment and how high the availability target.

??? note "The maths: the link budget equation"
    With transmit power $P_t$ (dBm), antenna gains $G_t, G_r$ (dBi), losses $L$ (dB) and free-space loss
    $L_{fs} = 20\log_{10}(4\pi d f_c/c)$, the received power is $P_r = P_t + G_t + G_r - L - L_{fs}$. The noise density is
    $N_0 = -174 + NF$ dBm/Hz at 290 K. The received $E_b/N_0 = P_r - N_0 - 10\log_{10} R_b$ must exceed the requirement:
    $$ M = \frac{E_b}{N_0}\Big|_{\text{rx}} - \Big(\frac{E_b}{N_0}\Big|_{\text{req}} - G_{\text{code}} + M_{\text{fade}}\Big) \ge 0. $$
    Since $L_{fs}$ grows as $20\log_{10} d$, every 6 dB of extra margin doubles the power-limited range. The usable range is the
    smaller of that range and the radio horizon $\sqrt{2kR_Eh_1} + \sqrt{2kR_Eh_2}$.

## Further reading

- D. Stacey, *Aeronautical Radio Communication Systems and Networks*, Wiley, 2008.
- N. Neji, R. de Lacerda, A. Azoulay, T. Letertre and O. Outtier, "Survey on the future aeronautical communication system and its development for continental communications," *IEEE Trans. Veh. Technol.*, vol. 62, no. 1, 2013.
- ITU-R Recommendation P.526, *Propagation by diffraction* (effective Earth radius and line-of-sight geometry); ITU-R P.528, *Propagation curves for aeronautical mobile and radionavigation services*.
- ICAO Doc 9869, *Performance-based Communication and Surveillance (PBCS) Manual*, 2nd ed., 2017.
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.

---

:octicons-arrow-left-24: [What Makes an Airborne Radio Different](airborne-vs-ground.md) &nbsp;·&nbsp; [Inside an Airborne Radio: Blocks, Boxes and Standards](airborne-radio-interior.md) :octicons-arrow-right-24:
