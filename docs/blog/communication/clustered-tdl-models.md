---
title: "Clustered and Tapped-Delay-Line Models"
description: "Multipath arrives in clusters. The Saleh–Valenzuela model, its extension to angles, and the 3GPP TDL and CDL models used in standards."
---

# Clustered and Tapped-Delay-Line Models

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why multipath arrives in **clusters** of rays
    - The **Saleh–Valenzuela** model: double-exponential decay
    - Clusters in **delay and angle**, the basis of geometric MIMO models
    - **TDL** and **CDL** models in 3GPP TR 38.901

    **Assumes:** [Delay Spread and Coherence Bandwidth](delay-spread-coherence-bandwidth.md).

---

## 1. Rays come in groups

A wall, a building or a piece of furniture does not reflect one ray: its rough surface and edges scatter many rays with
nearby delays and angles. Measurements, first indoors by Saleh and Valenzuela, show the impulse response as **clusters** of
rays. The clusters themselves arrive at random times and get weaker with delay, and the rays inside each cluster decay
again. The picture is a double exponential.

<div class="nf-demo" data-demo="c-tdl"></div>

Things to try:

- **Look at the bottom panel.** Each cluster is a compact blob in delay and angle: one direction, a few nanoseconds wide.
  That is what makes beamforming work: a beam pointed at a cluster collects most of its rays.
- **Raise the cluster decay Γ** to 80 ns: late clusters stay strong and the RMS delay spread grows.
- **Shorten the gap between clusters** to 15 ns: clusters overlap and the response looks like one continuous decay, the
  exponential power-delay profile of [Delay Spread and Coherence Bandwidth](delay-spread-coherence-bandwidth.md).
- **Set the angular spread to 0°**: all rays of a cluster arrive from one direction.

The original indoor measurements gave about 300 ns between clusters, 5 ns between rays, and decay constants of about 60 ns
(clusters) and 20 ns (rays).

## 2. Models used in standards

Simulating a system needs channels that are realistic and reproducible. 3GPP TR 38.901, used for 5G, has two families of
link-level models:

| Model | What it specifies | Used for |
|---|---|---|
| **TDL** (tapped delay line), TDL-A to TDL-E | a fixed list of tap delays and powers, normalised to a chosen delay spread; Rayleigh or Rician taps | single-antenna or simple multi-antenna link tests |
| **CDL** (clustered delay line), CDL-A to CDL-E | clusters with delays, powers and angles of departure and arrival, with rays spread around each cluster | multi-antenna and beamforming tests |

In both, A to C are non-line-of-sight and D and E contain a line-of-sight path. For system-level simulations, the same report
defines a **geometry-based stochastic model**: clusters are drawn from scenario statistics (urban macro, urban micro, indoor
hotspot) and the antenna patterns are applied per ray.

## 3. Why the angles matter later

A cluster seen by a large array has an angle, and for a very large array also a **distance**: the wavefront is curved across
the aperture. Clustered models written with plane waves per ray are exactly what breaks down in the near field, and they are
extended there with spherical wavefronts and visibility regions (Parts 5 and 6).

??? note "The maths: the Saleh–Valenzuela model"
    The impulse response is a sum over clusters $l$ and rays $k$:

    $$
    h(\tau) = \sum_{l}\sum_{k} \beta_{kl}\,e^{j\phi_{kl}}\,\delta(\tau - T_l - \tau_{kl}).
    $$

    Cluster arrivals and ray arrivals are Poisson processes with rates $\Lambda$ and $\lambda$:

    $$
    p(T_l \mid T_{l-1}) = \Lambda e^{-\Lambda(T_l - T_{l-1})},\qquad
    p(\tau_{kl} \mid \tau_{(k-1)l}) = \lambda e^{-\lambda(\tau_{kl} - \tau_{(k-1)l})}.
    $$

    The mean ray power decays twice:

    $$
    \mathbb E[\beta_{kl}^2] = \mathbb E[\beta_{00}^2]\;e^{-T_l/\Gamma}\;e^{-\tau_{kl}/\gamma},
    $$

    and the phases $\phi_{kl}$ are uniform. With angles, each cluster has a mean angle $\Theta_l$ and each ray an offset
    $\theta_{kl}$, commonly Laplacian with a spread of a few degrees.

## Further reading

- A. A. M. Saleh and R. A. Valenzuela, "A statistical model for indoor multipath propagation," *IEEE J. Sel. Areas Commun.*, vol. 5, no. 2, 1987.
- Q. H. Spencer et al., "Modeling the statistical time and angle of arrival characteristics of an indoor multipath channel," *IEEE J. Sel. Areas Commun.*, vol. 18, no. 3, 2000.
- 3GPP TR 38.901, *Study on channel model for frequencies from 0.5 to 100 GHz*.
- A. F. Molisch, *Wireless Communications*, 2nd ed., Wiley, 2011, ch. 7.

---

:octicons-arrow-left-24: [Flat or Selective, Slow or Fast: The Four Fading Regimes](fading-regimes.md) &nbsp;·&nbsp; [MIMO Channel Models](mimo-channel-models.md) :octicons-arrow-right-24:
