---
title: "In-Cabin Sensing"
description: "Radar inside a car: occupancy, seat-belt reminders and child presence detection from breathing, why the whole cabin is in the radar's near field, and what that means for processing. Interactive cabin demo."
---

# In-Cabin Sensing

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - What in-cabin radar does: **occupancy** and **child presence detection**
    - Separating the **living** from objects with a **breathing (motion) map**
    - Why the cabin is in the **near field**, and when far-field processing breaks

    **Assumes:** [Vital-Sign Monitoring with Radar](vital-signs.md).

---

## 1. The task

A 60 GHz radar in the roof lining or dashboard sees through seats and blankets, works in the dark and keeps no images of
faces. Its main jobs:

- **Occupancy** for airbags and seat-belt reminders: who is in which seat.
- **Child presence detection**: a child left in a parked car, possibly asleep under a blanket, must be detected and the
  owner alerted. Safety ratings now reward this (Euro NCAP includes child presence detection in its assessment).
- **Vital signs** and driver monitoring: breathing and drowsiness ([vital signs](vital-signs.md)).

The key observation is that **objects do not breathe**. A bag on a seat reflects strongly but is static; a sleeping child
reflects weakly but moves its chest a millimetre or two, which is a large phase change at 60 GHz.

## 2. Imaging the cabin

The demo forms a top-view image by **back-projection**: for every pixel it takes, at each element, the range profile at
the pixel's distance and corrects the phase. Range comes from the 4 GHz bandwidth (3.75 cm) and angle from the array. Over
8 seconds it builds a **breathing map**: the variation of each pixel over time, which removes everything static.

<div class="nf-demo" data-demo="cabin"></div>

Things to try:

- **Static image.** Seats, the bag and the people all reflect: occupancy cannot be read from it.
- **Breathing map.** Only the two occupants remain, including the child behind the driver.
- **Put a bag on the driver's seat.** It disappears from the breathing map: no false occupancy.
- **Array 15 cm, far-field beamforming.** The front seats are 1 m away, well inside the Fraunhofer distance (about 9 m): plane-wave processing leaves several radians of phase error across the array, and the spots blur. Near-field focusing keeps them sharp.
- **Array 2 cm.** The Fraunhofer distance drops to 16 cm and far-field processing works, but each spot is now about 7° wide (12 cm at 1 m): enough to tell seats apart, too coarse to tell a child from a bag next to it.

## 3. Near field by design

Inside a car every target is within 0.5–2.5 m. Any array large enough to separate seats by angle at that distance has a
Fraunhofer distance of several metres, so the whole cabin is in its near field. In-cabin radars therefore either keep the
array small and accept coarse angles, or use near-field (spherical-wave) processing, which costs nothing in hardware and
is the natural choice for larger roof-mounted arrays.

??? note "The maths: back-projection and the breathing map"
    With range-compressed profiles $p_{n,k}(\rho)$ (element $n$, frame $k$), the complex image at pixel $\mathbf q$ is

    $$
    I_k(\mathbf q) = \sum_n p_{n,k}\big(R_n(\mathbf q)\big)\, e^{j\frac{4\pi}{\lambda}R_n(\mathbf q)},\qquad
    R_n(\mathbf q) = \lVert\mathbf q - \mathbf e_n\rVert,
    $$

    and the breathing map is the standard deviation of $I_k(\mathbf q)$ over the frames. Far-field beamforming replaces
    $R_n(\mathbf q)$ with $\lVert\mathbf q\rVert - x_n\sin\theta_{\mathbf q}$, whose error grows as $x_n^2/(2\lVert\mathbf q\rVert)$.

## Further reading

- Euro NCAP, Safety Assist and occupant status assessment protocols (child presence detection), [euroncap.com](https://www.euroncap.com).
- C. Li, V. M. Lubecke, O. Boric-Lubecke and J. Lin, "A review on recent advances in Doppler radar sensors for noncontact healthcare monitoring," *IEEE Trans. Microw. Theory Techn.*, vol. 61, no. 5, 2013.

---

:octicons-arrow-left-24: [Vital-Sign Monitoring with Radar](vital-signs.md)
