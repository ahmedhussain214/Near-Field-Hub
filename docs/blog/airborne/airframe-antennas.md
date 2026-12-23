---
title: "Antennas on an Airframe: Placement, Shadowing and Diversity"
description: "An aircraft is a metal (or carbon) body that blocks half the sky for any antenna mounted on it. Blade, slot, wire and array antennas, where they go, how a bank angle shadows the link, and why critical radios have antennas on top and bottom."
---

# Antennas on an Airframe: Placement, Shadowing and Diversity

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - The antennas an aircraft carries: **blades, slots, wires, conformal arrays, dishes under radomes**
    - **Fuselage shadowing**: why a turn can cost 20 dB or more
    - **Top/bottom diversity**: selection, switching and combining
    - Placement constraints: isolation, pattern, lightning, drag, structure, radomes

    **Assumes:** [Coding and Interleaving Against Manoeuvre Blockages](coding-interleaving.md), [Diversity](../communication/diversity.md).

---

## 1. A sky cut in half

An antenna mounted on the upper fuselage sees the sky above the aircraft and, at best, grazing angles below; the fuselage and
wings hide the ground. A bottom-mounted antenna sees the ground and hides the sky. For a ground station at a few degrees below the
horizon, both may work in level flight, but **bank** the aircraft and one of them disappears behind the fuselage.

<div class="nf-demo" data-demo="a-ant"></div>

Things to try:

- **Defaults (bank −30°, 3 km altitude, station 60 km abeam, 2.9° below the horizon).** Banked away from the station, the top
  antenna is shadowed: **−25 dB**. The bottom antenna sees the station cleanly, and diversity (best of two) loses nothing.
- **Bank +30°.** The roles reverse: the top antenna now faces the station.
- **Station 10 km away (16.7° below the horizon), level flight.** The top antenna is already in the shadow of the fuselage;
  over the bank sweep it is shadowed by more than 10 dB for **59 %** of bank angles. A **single top antenna** is a poor choice for
  air-to-ground links at short range.
- **10 km altitude, 300 km range.** The station is less than 2° below the horizon: small bank angles shadow one antenna or the
  other. Over the sweep, diversity is never shadowed in this simple model.

## 2. The antenna farm

A large aircraft carries **dozens** of antennas: VHF voice and data (blades, top and bottom), HF (a wire, a notch in the fin, or a
probe), L-band blades for the transponder, DME, TCAS (often a directional array) and data links, GNSS patches on top, satcom
arrays or steered antennas on top of the fuselage, radar altimeter antennas underneath, the weather radar in the nose radome,
localiser and glide-slope antennas in the nose or fin, ELT and marker beacon antennas. Military aircraft add IFF, tactical data
links, UHF satcom, EW and conformal arrays.

| Type | Bands | Pattern | Notes |
|---|---|---|---|
| **Blade (monopole)** | VHF, UHF, L-band | omnidirectional in azimuth, one hemisphere | the workhorse; vertically polarised |
| **Annular slot / flush** | L-band, UHF | hemisphere | no drag, low observability |
| **Wire / notch / probe** | HF | complex, airframe excites currents | the airframe is part of the antenna; needs an automatic coupler |
| **Patch** | GNSS, Iridium | upper hemisphere, circular polarisation | |
| **Phased array / mechanically steered dish** | L, Ku, Ka satcom; CDL | high gain, steered | under a radome; tracking loop uses aircraft attitude |
| **Conformal arrays** | many | shaped | fighters and UAVs; integrated with structure |

## 3. Placement is a negotiation

Every position on an airframe is wanted by several systems, and each placement has to satisfy:

- **coverage**: the pattern must see the other end (ground stations, satellites, other aircraft) in all expected attitudes;
- **isolation** from other antennas: typically 20 to 60 dB between neighbours, the subject of the [next post](cosite-interference.md);
- **lightning zones**: the extremities (nose, wingtips, fin tip) are most likely to be struck; antennas there need stronger
  protection;
- **structure and aerodynamics**: holes in the skin need doublers, drag costs fuel, carbon-fibre skins need a conductive
  ground plane added;
- **radomes**: they must be transparent at the operating band, survive birds, hail, rain erosion and lightning (diverter strips),
  and not distort the pattern much (boresight error for tracking antennas).

Engineers predict installed patterns with computational electromagnetics on a model of the airframe and check them with scale
models or flight tests: the antenna on a bench is not the antenna on the aircraft.

??? note "The maths: diversity in the demo"
    Each antenna's gain towards the station is modelled as $0$ dB within its hemisphere and a smooth roll-off to $-25$ dB beyond
    a few degrees past its horizon, measured in the aircraft's frame after rotating the line of sight by the bank angle. The
    station's depression angle is computed with the 4/3-Earth geometry. Selection diversity keeps the better of the two:
    $G_{div} = \max(G_{top}, G_{bottom})$; maximum-ratio combining would add the two powers coherently when both are usable.

## Further reading

- T. Macnamara, *Introduction to Antenna Placement and Installation*, Wiley, 2010.
- R. A. Burberry, *VHF and UHF Antennas*, IEE Electromagnetic Waves Series 35, Peter Peregrinus, 1992 (aircraft installations).
- R. C. Johnson (ed.), *Antenna Engineering Handbook*, 3rd ed., McGraw-Hill, 1993 (chapter on aircraft antennas).
- D. J. Kozakoff, *Analysis of Radome-Enclosed Antennas*, 2nd ed., Artech House, 2010.

---

:octicons-arrow-left-24: [Coding and Interleaving Against Manoeuvre Blockages](coding-interleaving.md) &nbsp;·&nbsp; [Co-Site Interference: Many Radios, One Airframe](cosite-interference.md) :octicons-arrow-right-24:
