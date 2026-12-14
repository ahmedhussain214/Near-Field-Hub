---
title: "Received Signal Strength and Fingerprinting"
description: "Distance from received power with a path-loss model, why shadowing makes it inaccurate, and how fingerprinting turns shadowing into a signature. Interactive demo."
---

# Received Signal Strength and Fingerprinting

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - The **path-loss model** and converting power to distance
    - **Shadowing**: why RSS ranging is biased, and why averaging does not help
    - **Fingerprinting**: matching against a surveyed map (k nearest neighbours)

---

## 1. Power falls with distance

Every receiver already reports signal strength, so RSS positioning needs no new hardware. Received power falls with distance as

$$
P_r(d) = P_0 - 10\,n\log_{10}\frac{d}{d_0} + X_\sigma \quad [\text{dBm}],
$$

where $n$ is the path-loss exponent (2 in free space, about 2–4 indoors) and $X_\sigma$ is **shadowing**: a few dB to over
10 dB of variation from walls, furniture and bodies. Inverting the model gives a distance, and then trilateration.

The problem is that shadowing is large and fixed in space. With $n = 2.5$, each dB of error changes the distance by about 10 %,
so 6 dB of shadowing gives a ±70 % range error that is the same every time you measure at that spot.

## 2. Fingerprinting: use the shadowing

Instead of modelling the environment, **measure it**: walk the area once and store the RSS vector from all access points at
many reference points (the radio map). Online, find the stored vectors closest to the new measurement and average their
positions (k nearest neighbours). The shadowing that ruins the path-loss model now becomes a signature of the location.

<div class="nf-demo" data-demo="rss"></div>

Things to try:

- **Shadowing 0 dB.** The path-loss method works well, because the model is exact.
- **Shadowing 6–10 dB.** The path-loss cloud lands in the wrong place (bias). Switch to fingerprinting: it centres on the target again.
- **k.** One neighbour snaps to grid points; 3–4 neighbours interpolate between them.

??? note "The maths: k-nearest-neighbour fingerprinting"
    The database holds reference positions $\mathbf q_j$ with RSS vectors $\mathbf s_j$. For a measurement $\mathbf s$,
    compute the distances $D_j = \lVert\mathbf s - \mathbf s_j\rVert$, take the $k$ smallest and estimate
    $\hat{\mathbf p} = \frac1k\sum_{j\in\mathcal N_k}\mathbf q_j$ (or weight by $1/D_j$). Probabilistic versions store a
    distribution per point; learning-based versions train a neural network on the map. All of them need the map to stay current.

## 3. Pros and cons

| | For | Against |
|---|---|---|
| **RSS + path loss** | no extra hardware, no sync, cheap | biased by shadowing; needs transmit power and $n$; device and body orientation matter |
| **Fingerprinting** | metre-level indoors with existing Wi-Fi/BLE | survey effort; map ages when furniture or APs change; site-specific |

## Further reading

- P. Bahl and V. N. Padmanabhan, "RADAR: An in-building RF-based user location and tracking system," *Proc. IEEE INFOCOM*, 2000.
- T. S. Rappaport, *Wireless Communications: Principles and Practice*, 2nd ed., Prentice Hall, 2002.
