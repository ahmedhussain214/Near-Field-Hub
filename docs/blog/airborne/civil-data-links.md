---
title: "Civil Aeronautical Data Links: ACARS to ADS-B and LDACS"
description: "How airliners exchange data with the ground and with each other: ACARS, VDL Mode 2, CPDLC and ADS-C, HFDL, satellite data links, ADS-B on 1090 MHz and UAT, and the coming LDACS and AeroMACS, with an interactive 1090 MHz extended squitter."
---

# Civil Aeronautical Data Links: ACARS to ADS-B and LDACS

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 9 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - **ACARS** and **VDL Mode 2**: the VHF data links that carry airline and ATC messages
    - **CPDLC** and **ADS-C**: controller–pilot messages and contract surveillance, over VHF, HF or satellite
    - **ADS-B**: the 1090 MHz extended squitter waveform, its spectrum and its limits (garble, capacity, no authentication)
    - Beyond line of sight and the future: **HFDL**, **satcom**, **LDACS**, **AeroMACS**

    **Assumes:** [Where Airborne Radios Live in the Spectrum](aeronautical-spectrum.md), [Why Airborne Links Favour Non-Coherent Modulation](noncoherent-modulation.md).

---

## 1. The layers of civil data link

| Link | Band | Waveform and rate | Carries | Status |
|---|---|---|---|---|
| **ACARS** (ARINC 618) | VHF 118–137 MHz | MSK on AM, 2400 b/s, character-oriented | airline operations (OOOI times, weather, maintenance), FANS 1/A | since 1978, still everywhere |
| **VDL Mode 2** (ARINC 631) | VHF, 25 kHz | D8PSK, 31.5 kb/s, CSMA | ACARS over AVLC, ATN B1 CPDLC (Europe), FANS 1/A+ | main continental data link |
| **HFDL** (ARINC 635) | HF 2.8–22 MHz | PSK, 300 to 1800 b/s, adaptive | ACARS and FANS beyond line of sight | oceanic and polar backup |
| **Satcom** | L-band (Inmarsat, Iridium) | coherent QPSK and higher | ACARS, CPDLC, ADS-C, voice | oceanic primary |
| **Mode S** (1030/1090 MHz) | L-band | DPSK up, PPM down | surveillance, datalink (Comm-B) | ubiquitous |
| **ADS-B 1090ES** | 1090 MHz | PPM, 1 Mb/s, 112-bit squitters | position, velocity, identity broadcast | mandated in many regions |
| **UAT** | 978 MHz | CPFSK h = 0.6, 1.04 Mb/s | ADS-B, FIS-B weather, TIS-B | US below FL180 |
| **AeroMACS** | 5091–5150 MHz | OFDMA (IEEE 802.16-based) | airport surface communications | deployed at some airports |
| **LDACS** | 960–1164 MHz | OFDM, coherent, cellular | future ATM data link with authentication | standardisation and trials |

**CPDLC** (controller–pilot data link communications) replaces routine voice exchanges ("climb to FL350") with text messages; it
runs over VDL Mode 2 on the continents and over satellite or HFDL over the oceans. **ADS-C** (contract) sends position reports
to the controller on request or periodically, the surveillance of oceanic airspace before space-based ADS-B.

## 2. ADS-B on 1090 MHz: a non-coherent waveform that everyone can receive

Each equipped aircraft broadcasts **extended squitters**, about six times per second: position, velocity, identification. The
waveform reuses the Mode S transponder reply: an 8 µs **preamble** of four pulses, then **112 bits** in pulse-position
modulation at 1 Mb/s (a pulse in the first half of the bit period means 1, in the second half 0), ending with a 24-bit CRC.

<div class="nf-demo" data-demo="a-adsb"></div>

Things to try:

- **Defaults (15 dB, no interferer).** The envelope shows the preamble and the bit pulses; the spectrum is about 2 MHz wide around
  1090 MHz. No bit errors. The receiver needs **no carrier phase**: it compares the energy in the two halves of each bit, so it
  works with any Doppler and very simple hardware. Hobbyist receivers and the OpenSky network pick up these signals worldwide.
- **SNR 8 dB.** Still no errors in this realisation: PPM with energy comparison is robust.
- **A second squitter 40 µs later at −3 dB.** The two messages overlap (**garble**); the stronger one still decodes. Receivers rely
  on this **capture** effect.
- **Delay 3 µs, level 0 dB.** Two equal-strength overlapping squitters: **27 bit errors**. The 1090 MHz channel is shared by
  secondary radar replies, TCAS and every ADS-B aircraft in view; in dense airspace, garble is the capacity limit of the system.

## 3. The limits of civil data links

- **Capacity**: VHF data channels are congested in busy airspace; Europe moved voice to 8.33 kHz spacing to find channels; VDL Mode
  2's CSMA degrades as load grows.
- **Latency and continuity**: oceanic links through satellites and HF have seconds to minutes of latency; RCP specifications set
  what is acceptable for each separation standard.
- **Security**: ACARS and ADS-B were designed without encryption or authentication. ADS-B messages can be received by anyone and,
  in principle, **spoofed**; ground systems cross-check with radar and multilateration. LDACS and newer data link standards add
  authentication.
- **Legacy**: every new link must coexist with the old ones for decades, because aircraft fleets are retrofitted slowly.

??? note "The maths: PPM detection and the 1090 MHz channel"
    With bit period $T = 1\,\mu$s, a 1 is a pulse in $[0, T/2)$ and a 0 a pulse in $[T/2, T)$. An envelope detector compares the
    energies $E_1$ and $E_2$ in the two halves; with non-coherent detection of two orthogonal positions in white noise,
    $P_b = \tfrac12 e^{-E_b/2N_0}$ (as for non-coherent binary FSK). The message lasts 120 µs (8 µs preamble + 112 µs data); with
    about six squitters per second per aircraft plus transponder replies, a receiver within range of hundreds of aircraft sees a
    channel occupancy where overlaps are frequent, and decoding then relies on the power difference between overlapping messages.

## Further reading

- ARINC 618 (*Air/Ground Character-Oriented Protocol*, ACARS), ARINC 631 (VDL Mode 2), ARINC 635 (HFDL), ARINC 622 (ATS data link over ACARS).
- ICAO Annex 10, *Aeronautical Telecommunications*, Volume III (communication systems) and Volume IV (surveillance radar and collision avoidance systems).
- RTCA DO-260B / EUROCAE ED-102A, *MOPS for 1090 MHz Extended Squitter ADS-B and TIS-B*; RTCA DO-282B, *MOPS for UAT ADS-B*.
- M. Strohmeier, V. Lenders and I. Martinovic, "On the security of the automatic dependent surveillance-broadcast protocol," *IEEE Commun. Surveys & Tutorials*, vol. 17, no. 2, 2015.
- M. Schäfer, M. Strohmeier, V. Lenders, I. Martinovic and M. Wilhelm, "Bringing up OpenSky: a large-scale ADS-B sensor network for research," *Proc. IPSN*, 2014.
- M. Schnell, U. Epple, D. Shutin and N. Schneckenburger, "LDACS: future aeronautical communications for air-traffic management," *IEEE Commun. Mag.*, vol. 52, no. 5, 2014.
- N. Neji et al., "Survey on the future aeronautical communication system and its development for continental communications," *IEEE Trans. Veh. Technol.*, vol. 62, no. 1, 2013.

---

:octicons-arrow-left-24: [Where Airborne Radios Live in the Spectrum](aeronautical-spectrum.md) &nbsp;·&nbsp; [Military and UAS Data Links: Latency, Range and Robustness](military-uas-data-links.md) :octicons-arrow-right-24:
