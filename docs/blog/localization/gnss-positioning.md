---
title: "GNSS and Positioning Systems"
description: "How satellite positioning solves for the receiver clock, and a compact map of GNSS, cellular, Wi-Fi, Bluetooth and UWB positioning. Interactive pseudorange demo."
---

# GNSS and Positioning Systems

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 6 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - **Pseudoranges** and the receiver clock as an extra unknown
    - Why GNSS needs **four satellites** in 3D
    - A map of today's positioning systems: GNSS, cellular, Wi-Fi, Bluetooth, UWB

    **Assumes:** [ToA](toa-trilateration.md), [TDoA](tdoa-multilateration.md).

---

## 1. Ranging with a cheap clock

GNSS satellites (GPS, Galileo, GLONASS, BeiDou) carry atomic clocks and broadcast their time and orbit. A receiver measures
when each signal arrives using its **own** clock, a cheap crystal that can be off by milliseconds. Every measured range is
therefore wrong by the same amount, $c\,\delta t$; hence the name **pseudorange**:

$$
\rho_i = \lVert\mathbf p - \mathbf s_i\rVert + c\,\delta t + \varepsilon_i .
$$

Treating $c\,\delta t$ as one more unknown is the key idea: three position coordinates plus the clock need **four
satellites**. As a bonus, the receiver recovers precise time. (Mathematically this is TDoA in disguise: the common clock
error cancels in the differences.)

<div class="nf-demo" data-demo="gnss"></div>

Things to try:

- **Watch the iterations.** The pink measured circles do not meet. Each Gauss–Newton step adjusts position and clock until the
  corrected (dashed) circles meet at the receiver.
- **Three satellites** in this 2D cartoon (x, y, clock) give an exact fit: no redundancy, so noise maps straight into the solution.
- **Bunched satellites.** Drag them close together: the geometry (DOP) worsens and the fix degrades.

??? note "The maths: the navigation solution"
    Unknowns $\boldsymbol\xi = (x, y, z, b)$ with $b = c\,\delta t$. Linearise around a guess and iterate:

    $$
    \boldsymbol\xi_{k+1} = \boldsymbol\xi_k - (\mathbf G^\mathsf T\mathbf G)^{-1}\mathbf G^\mathsf T\boldsymbol\epsilon,
    \qquad \mathbf G = \begin{bmatrix}\mathbf u_1^\mathsf T & 1\\ \vdots & \vdots\\ \mathbf u_n^\mathsf T & 1\end{bmatrix}.
    $$

    $(\mathbf G^\mathsf T\mathbf G)^{-1}$ also gives GDOP, PDOP, HDOP and TDOP. Error sources include satellite clock and
    orbit errors, ionospheric and tropospheric delay, multipath and receiver noise. Differential corrections (DGNSS, SBAS, RTK)
    remove the common ones.

## 2. The positioning landscape

| System | Main method | Typical accuracy | Notes |
|---|---|---|---|
| **GNSS** (GPS, Galileo, …) | pseudorange ToA | a few metres; cm with RTK | outdoors; weak indoors; ~20,000 km orbits |
| **Cellular 4G/5G** | OTDOA / DL-TDOA, UL-TDOA, multi-RTT, AoA/AoD, E-CID | tens of m (LTE) to sub-metre (5G NR, FR2) | network-assisted (A-GNSS); emergency-call location |
| **Wi-Fi** | RSS fingerprinting; FTM round-trip time (802.11mc/az) | a few m (RSS); ~1 m (FTM) | uses existing access points |
| **Bluetooth LE** | RSS proximity; AoA/AoD (v5.1); Channel Sounding (v6.0) | m (RSS); sub-m (AoA, CS) | beacons, tags, phones, car keys |
| **UWB** (802.15.4a/z) | two-way ranging, TDoA | ~10 cm | ≥ 500 MHz bandwidth; secure ranging for access |
| **Terrestrial beacons** | TDoA | metres, incl. vertical | GNSS backup, indoor/urban |

The trend is towards **hybrid** solutions: fusing several of these with inertial sensors ([Part 3](kalman-filter.md)), and
towards large arrays that locate users from a single base station ([Part 2](near-field-single-anchor.md)).

## Further reading

- E. D. Kaplan and C. J. Hegarty (eds.), *Understanding GPS/GNSS: Principles and Applications*, 3rd ed., Artech House, 2017.
- A. Bensky, *Wireless Positioning Technologies and Applications*, 2nd ed., Artech House, 2016.
