---
title: "How an Aircraft Tactical Data Link Network Is Designed"
description: "What a tactical data link carries, how a Link 16 network is planned (NPGs, slot blocks, nets, relays, time reference), how line of sight shapes it, and how other links (Link 11, Link 22, JREAP, TTNT) compare."
---

# How an Aircraft Tactical Data Link Network Is Designed

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - What a **tactical data link** is: formatted messages, not a pipe
    - **Network design**: participation groups, time-slot blocks, stacked nets, relays
    - **Time and navigation**: network time reference, round-trip timing, PPLI
    - **Line of sight** at L-band: radio horizon, airborne relays and range modes

    **Assumes:** [Link 16: TDMA, CCSK and 77 000 Hops per Second](link-16.md).

---

## 1. Links carry a picture, not bits

A **tactical data link (TDL)** exchanges short, rigidly **formatted messages** among aircraft, ships, ground units and command
centres: "track 12345 is at this position, heading, speed, identity", "engage this target", "I am here with this fuel and
weapons". In Link 16 these are the **J-series** messages; Link 11 uses M-series. Every participant contributes what its sensors
see and receives everybody else's contributions, so all share one **common operational picture**.

| Link | Medium | Access | Typical rate | Role |
|---|---|---|---|---|
| **Link 11** (TADIL A) | HF / UHF | polled by a net control station | 1364 or 2250 b/s | legacy naval and air C2 |
| **Link 16** (TADIL J) | L-band, LOS | TDMA, hopped, CCSK | 28.8 to 115.2 kb/s per net | joint air, sea, land picture and control |
| **Link 22** | HF / UHF | TDMA | low kb/s | Link 11 replacement, beyond line of sight |
| **JREAP** (MIL-STD-3011) | satellite, IP, serial | carries J-series over other bearers | bearer-dependent | range extension beyond LOS |
| **TTNT** and similar IP data links | L-band | ad hoc, contention-based | Mb/s | high-rate networking among aircraft |

## 2. Designing a Link 16 network

The network is **planned before the mission** and loaded into every terminal (an "initialisation load"):

- **Network participation groups (NPGs)** separate traffic by function: precise position and identification (PPLI),
  surveillance tracks, electronic warfare, mission management, weapons coordination, voice, and more.
- Each NPG gets **time-slot blocks** (set, index, RRN) for each participant: a fighter might report its PPLI at RRN 9 (every
  1.5 s) while a surveillance aircraft gets many slots for tracks. The designer balances the 98 304 slots of each epoch.
- **Stacked nets:** up to 127 nets share the same time slots by using different hopping patterns, so separate groups (say, two
  fighter flights) can each have "their" slot without colliding.
- **Contention access** lets several terminals use a pool of slots for low-rate messages, accepting occasional collisions.
- **Relays:** a slot pair (receive in one, retransmit in another) extends coverage beyond one unit's line of sight, at the
  cost of capacity and one slot of latency.

## 3. Time and position

All terminals must agree on time to well within a pulse. One unit is the **network time reference (NTR)**; terminals entering
the net first synchronise coarsely from received messages, then refine with **round-trip timing**: an RTT interrogation and reply
measures the propagation delay to a time-quality source. The same timing on every PPLI message gives pseudo-ranges to other
participants, from which Link 16 provides **relative navigation**, a useful backup to GPS.

## 4. Line of sight

<div class="nf-demo" data-demo="t-tdl"></div>

Things to try:

- **Aircraft at 9 km, ship antenna at 30 m.** The aircraft's radio horizon is 391 km, the ship's 23 km, so the direct link
  reaches about 414 km (223 nmi).
- **Two ships at 30 m.** Only about 46 km apart before the Earth blocks the path; an **airborne relay** at 9 km bridges them.
- **Two aircraft at 10 km, 800 km apart.** Geometrically visible (horizon 824 km), but the 2.7 ms flight time exceeds the 1.85 ms
  guard of the normal range mode; it needs the extended (500 nmi) mode, or a relay.
- **Path loss.** Within line of sight the budget at 1.1 GHz is comfortable (a positive chip SNR at 400 km for 200 W into omni
  antennas): range is set by **geometry and timing**, not power.

This is why airborne early-warning aircraft, tankers and high-flying fighters serve as relays and time references for the
whole network, and why beyond-line-of-sight extension runs over satellite and terrestrial bearers (JREAP).

??? note "The maths: radio horizon and guard time"
    With standard refraction the Earth's radius is scaled by $k = 4/3$ ($kR \approx 8500$ km). The horizon distance from height
    $h$ is $d_h = \sqrt{2kRh}$, about $4.12\sqrt{h\,[\text{m}]}$ km, and two antennas see each other out to
    $d_{h1} + d_{h2}$. The propagation guard for maximum range $D$ is $D/c$: 300 nmi = 556 km gives 1.85 ms, 500 nmi = 926 km
    gives 3.09 ms.

## Further reading

- Northrop Grumman, *Understanding Voice and Data Link Networking*, Northrop Grumman Mission Systems, 2014.
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.
- MIL-STD-3011, *Joint Range Extension Application Protocol (JREAP)*.
- ITU-R Recommendation P.526, *Propagation by diffraction* (effective Earth radius and line-of-sight geometry).

---

:octicons-arrow-left-24: [Automatic Modulation Classification](modulation-classification.md) &nbsp;·&nbsp; [MANETs: Networks Without Infrastructure](manet.md) :octicons-arrow-right-24:
