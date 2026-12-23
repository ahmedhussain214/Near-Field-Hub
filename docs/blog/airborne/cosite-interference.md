---
title: "Co-Site Interference: Many Radios, One Airframe"
description: "When a transmitter and a receiver sit a few metres apart, the transmitter's broadband noise and its carrier can deafen the receiver even on a different frequency. Desensitisation, blocking, intermodulation, and the mitigations: isolation, filters, low-noise synthesisers, frequency planning and blanking."
---

# Co-Site Interference: Many Radios, One Airframe

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The three co-site mechanisms: **transmitter noise**, **blocking** and **intermodulation**
    - **Desensitisation** from far-out phase noise, and why isolation and filters matter
    - Mitigations: antenna placement, **cavity and tracking filters**, frequency planning, **suppression buses** and blanking
    - How EMC is verified: DO-160 sections 20/21, MIL-STD-461 and 464, installation tests

    **Assumes:** [Antennas on an Airframe: Placement, Shadowing and Diversity](airframe-antennas.md).

---

## 1. Neighbours a few metres apart

On a ground site, antennas can be hundreds of metres apart. On an aircraft, a 50 W UHF transmitter and a receiver listening for a
signal at −110 dBm may be **3 to 10 m apart**, with only **20 to 50 dB** of antenna-to-antenna isolation. Even on different
frequencies, the transmitter can harm the receiver in three ways:

1. **Transmitter noise**: the transmitter's phase noise and broadband noise extend far from its carrier and land in the victim's
   channel as extra noise (**desensitisation**).
2. **Blocking**: the transmitter's carrier itself is so strong at the victim's input that it compresses the LNA or mixer.
3. **Intermodulation**: two or more strong signals mix in a nonlinearity (in the receiver, or even in corroded metal joints on
   the airframe, "rusty bolt" effect) and produce products on the victim's frequency.

<div class="nf-demo" data-demo="a-cosite"></div>

Things to try:

- **Defaults (20 W, 35 dB isolation, 5 MHz separation, −150 dBc/Hz far-out noise, no filter).** The transmitter's noise reaches the
  victim at **−142 dBm/Hz**, 26 dB above its own noise floor: the victim is **desensitised by 26 dB**, its range shrinking about
  20 times. The carrier arrives at **+8 dBm**, enough to overload most front ends.
- **Separation 50 MHz.** Still 26 dB: once past the close-in phase noise, the transmitter's **far-out noise floor** is flat; more
  frequency separation alone does not help.
- **Separation 10 MHz with a 50 dB transmit filter.** Desensitisation falls to **0 dB**: a cavity or tracking filter on the
  transmitter is the classic airborne cure.
- **Isolation 60 dB (no filter).** **3.5 dB** of desensitisation and the carrier down to −17 dBm: antenna separation and
  placement buy a lot, but 60 dB is hard to get on a small airframe.
- **Far-out noise −165 dBc/Hz.** **12 dB**: a cleaner synthesiser and PA chain help, but not enough on their own.
- **Separation 0.2 MHz.** Close-in phase noise dominates: **40 dB** of desensitisation; co-channel and adjacent-channel operation on
  the same airframe is simply not possible without time sharing.

## 2. The mitigation toolbox

| Mitigation | How it helps | Airborne example |
|---|---|---|
| **Antenna placement** | more isolation (distance, the fuselage between antennas, cross-polarisation) | VHF COM 1 top, COM 2 bottom |
| **Transmit filters** (cavity, tracking, harmonic) | cut transmitter noise and harmonics at the victim's frequency | tracking filters on UHF and VHF tactical radios |
| **Receive preselectors** | reject the strong carrier before the LNA | narrow front-end filters, high-linearity LNAs |
| **Low-noise synthesisers** | lower far-out noise | modern direct digital synthesis and clean PLLs |
| **Frequency planning** | keep co-located radios apart in frequency, avoid intermodulation products | channel assignments checked against IM tables |
| **Time sharing, blanking, suppression** | the victim ignores or the transmitter defers during transmissions | the **L-band suppression bus** linking transponder, DME, TCAS and data links; Link 16 avoids 1030/1090 MHz |
| **Interference cancellation** | subtract a sampled copy of the transmitter from the receiver input | adaptive co-site cancellers in some military platforms |

## 3. Verifying electromagnetic compatibility

EMC is proven at three levels: **equipment** (DO-160 section 21 emissions and section 20 susceptibility; MIL-STD-461 conducted and
radiated tests), **system** (MIL-STD-464 E³ requirements, HIRF and lightning for the whole aircraft), and **installation**
(ground and flight tests with all radios operating: a test matrix of every transmitter against every receiver, looking for
degraded sensitivity, false alarms on displays, audio breakthrough). Adding a new radio to an existing aircraft means repeating
that matrix, which is part of why integration costs more than the radio.

??? note "The maths: desensitisation"
    The transmitter's noise density at offset $\Delta f$ is $P_t + \mathcal{L}(\Delta f)$ dBm/Hz, where $\mathcal{L}$ is the
    single-sideband noise in dBc/Hz (close-in following Leeson's $1/\Delta f^2$ slope, then a flat floor). At the victim it is
    reduced by the isolation $I$ and any transmit filter attenuation $A_f$: $N_{tx} = P_t + \mathcal{L}(\Delta f) - I - A_f$.
    The victim's own noise density is $N_{rx} = -174 + NF$ dBm/Hz. Desensitisation is
    $$ D = 10\log_{10}\big(1 + 10^{(N_{tx} - N_{rx})/10}\big) \text{ dB}, $$
    and since free-space range scales as $10^{-D/20}$, every 6 dB of desensitisation halves the victim's range.

## Further reading

- C. R. Paul, *Introduction to Electromagnetic Compatibility*, 2nd ed., Wiley, 2006; H. W. Ott, *Electromagnetic Compatibility Engineering*, Wiley, 2009.
- D. B. Leeson, "A simple model of feedback oscillator noise spectrum," *Proc. IEEE*, vol. 54, no. 2, 1966.
- RTCA DO-160G / EUROCAE ED-14G, *Environmental Conditions and Test Procedures for Airborne Equipment*, 2010 (sections 20 and 21: RF susceptibility and emissions).
- MIL-STD-461G, *Requirements for the Control of Electromagnetic Interference Characteristics of Subsystems and Equipment*, 2015; MIL-STD-464C, *Electromagnetic Environmental Effects Requirements for Systems*.
- T. Macnamara, *Introduction to Antenna Placement and Installation*, Wiley, 2010.

---

:octicons-arrow-left-24: [Antennas on an Airframe: Placement, Shadowing and Diversity](airframe-antennas.md) &nbsp;·&nbsp; [Where Airborne Radios Live in the Spectrum](aeronautical-spectrum.md) :octicons-arrow-right-24:
