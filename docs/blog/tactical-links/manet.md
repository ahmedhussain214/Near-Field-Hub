---
title: "MANETs: Networks Without Infrastructure"
description: "Mobile ad hoc networks route data over radios that move: links appear and break, the network partitions and merges. Proactive versus reactive routing, scaling, and what changes for aircraft."
---

# MANETs: Networks Without Infrastructure

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - What a **MANET** is: every radio is also a router
    - **Connectivity** depends on density and range; partitions happen
    - **Proactive** (OLSR) versus **reactive** (AODV) routing: overhead against delay
    - Tactical MANETs: **TDMA**, multicast, position-aware routing and airborne backbones

    **Assumes:** [How an Aircraft Tactical Data Link Network Is Designed](tactical-data-links.md).

---

## 1. Every node is a router

In a **mobile ad hoc network (MANET)** there is no base station: each radio forwards traffic for others, so messages reach
destinations beyond direct range by hopping through intermediate nodes. Tactical networking waveforms (ESSOR's high-data-rate
waveform, the NATO narrowband waveform, TTNT among aircraft, and soldier radios) are MANETs. Their difficulty is that **the
topology changes all the time**: nodes move, links fade in and out, the network splits into islands and merges again.

<div class="nf-demo" data-demo="t-manet"></div>

Things to try:

- **20 nodes, 5 km range.** The 20 km × 20 km area is barely covered: the network is often **partitioned** and the source may
  have no route at all.
- **Range 8 km.** Almost every pair connects, routes are 2 to 4 hops, and links change slowly.
- **Speed 300 m/s (aircraft).** Links change many times a second: any route found is soon stale.
- **Switch protocols.** The proactive protocol pays a steady overhead that grows with the square of the node count; the reactive
  one is cheap when the topology is quiet but bursts after every route break.

## 2. Routing families

| Family | Examples | How it works | Good for | Weak at |
|---|---|---|---|---|
| **Proactive** (table-driven) | OLSR, OLSRv2 | nodes exchange HELLOs and flood topology updates through multipoint relays; routes to all destinations always ready | many flows, low latency | overhead grows with N² and with mobility |
| **Reactive** (on-demand) | AODV, DSR | flood a route request when a route is needed; the destination replies | few flows, quiet topology | first-packet delay, floods after breaks |
| **Position-based** | greedy geographic forwarding | forward to the neighbour closest to the destination's position | fast mobility, when positions are known (as in a TDL) | voids with no closer neighbour |
| **Hybrid / cluster** | zone routing, backbones | proactive inside a cluster, reactive or backbone between clusters | large networks | complexity |

## 3. Tactical MANETs are different

- **Medium access:** tactical waveforms prefer **TDMA** or scheduled access over Wi-Fi-style contention: predictable latency,
  no hidden-terminal collapse, and time slots that also support hopping and low probability of detection.
- **Multicast and broadcast** dominate: position reports and situational awareness go to everybody, which is why Link 16 is a
  broadcast TDMA network rather than a routed one.
- **Position knowledge** is free (every node reports its position), which enables geographic routing and predicting when links
  will break.
- **Airborne nodes** at altitude see far and make natural **backbones** linking ground islands, the same role they play as
  relays for Link 16.
- **Security:** routing control traffic is itself a target (spoofed routes, black holes) and must be authenticated.

??? note "The maths: connectivity and overhead scaling"
    For $N$ nodes uniformly placed in an area $A$ with range $r$, the mean number of neighbours is about $N\pi r^2/A$;
    the network becomes connected with high probability when this exceeds roughly $\ln N$ (the Gupta–Kumar threshold). Proactive
    link-state routing floods each node's update to all others, so control traffic scales like $N^2$ per update period (multipoint
    relays reduce the constant, not the order). Reactive routing costs roughly $N$ transmissions per route discovery, times the
    route-break rate, which grows linearly with node speed over range.

## Further reading

- S. Corson and J. Macker, *Mobile Ad hoc Networking (MANET): Routing Protocol Performance Issues and Evaluation Considerations*, IETF RFC 2501, 1999.
- T. Clausen and P. Jacquet, *Optimized Link State Routing Protocol (OLSR)*, IETF RFC 3626, 2003; OLSRv2: RFC 7181, 2014.
- C. Perkins, E. Belding-Royer and S. Das, *Ad hoc On-Demand Distance Vector (AODV) Routing*, IETF RFC 3561, 2003.
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.

---

:octicons-arrow-left-24: [How an Aircraft Tactical Data Link Network Is Designed](tactical-data-links.md) &nbsp;·&nbsp; [Designing Radios for Fast-Moving Aircraft](airborne-radios.md) :octicons-arrow-right-24:
