---
title: "Tracking a User with One Near-Field Array"
description: "Continuous single-anchor localization of a moving user, and how the same estimate drives near-field beam focusing. Interactive tracking demo."
---

# Tracking a User with One Near-Field Array

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 4 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - **Tracking** a moving user from one array, one pilot at a time
    - Local search around the previous estimate, and recovery when the track is lost
    - Why localization and **beam focusing** are the same problem in the near field

    **Assumes:** [Single-Anchor Localization](near-field-single-anchor.md).

---

## 1. From a snapshot to a track

A user walking in front of a base station or access point sends a short pilot every few milliseconds. Each pilot gives a
position estimate, as in the [previous posts](near-field-single-anchor.md). Searching the whole room every time is wasteful: the
user can only have moved a little, so the array searches a small window around its last estimate and refines it coarse-to-fine.

<div class="nf-demo" data-demo="nf-track"></div>

Things to try:

- **SNR −10 dB.** The track gets noisy but holds: hundreds of antennas add up coherently.
- **Small array (0.2 m).** Range accuracy collapses away from the array; the track wobbles along the line of sight.
- **Walking speed 3 m/s.** The search window must cover the motion between pilots; faster users need more frequent pilots or a motion model ([Kalman filter](kalman-filter.md)).

## 2. Localization = beam management

In the near field, focusing a beam on a user requires knowing its position in angle **and** range
([Beam Focusing](../introduction/beam-focusing.md)). The position estimate is therefore not a by-product but the input to the
beamformer. In the far field, beam management only needs the angle and is usually done by sweeping a codebook of beams.
In the near field the codebook becomes a polar grid of focal points, and tracking the position replaces the sweep.

??? note "Practical notes"
    - **Hierarchical search**: start on a coarse polar grid, then refine; or use a two-stage estimate (angle from a far-field FFT, then range).
    - **Hybrid arrays**: with few RF chains, the array only sees beamformed measurements; the pilots must then be combined over several analog beams.
    - **Motion models**: a Kalman or particle filter on top of the snapshots smooths the track and keeps the search window small.

## Further reading

- See the [reading list](../../papers.md) for near-field beam training and tracking.
