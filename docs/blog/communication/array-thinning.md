---
title: "Reconfigurable Array Thinning"
description: "Switching on a subset of a dense array: irregular layouts without grating lobes, chosen by particle swarm optimisation either once (low sidelobes) or for the users present (sum rate)."
---

# Reconfigurable Array Thinning

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Fixed sparse layouts (nested, coprime, MRA) and why they do not fit multiuser near-field links
    - **Thinning**: a dense λ/2 array with RF switches, N_T of N elements on
    - Two objectives: lowest grating/sidelobes (**GTA**) or highest sum rate (**STA**)
    - Particle swarm optimisation over binary layouts

    **Assumes:** [Sparse and Modular Arrays: Grating Lobes in Angle and Range](sparse-modular-arrays.md).

---

## 1. Three ways to get a sparse aperture

Structured sparse arrays from direction finding (minimum-redundancy, nested, coprime) maximise the difference coarray, so they
resolve more sources than elements from second-order statistics. They are fixed at installation and their sidelobes are high
(around −5 dB). **Movable antennas** reposition each element mechanically for the current channel. **Array thinning** does the
same electronically: a dense λ/2 array is installed, and RF switches turn on only $N_T$ elements chosen for the users present.
Nothing moves, and a faulty element is simply left off. The price is the installed dense array: 320 elements for 32 active.

## 2. What to optimise

With a binary vector $\mathbf b$ (1 = on), exactly $N_T$ ones and both edge elements on (to keep the aperture):

- **GTA** (grating-lobe-aware thinning) minimises the worst peak sidelobe of the angular pattern over the coverage sector. Range
  needs no attention: [uniform sparse arrays have no range replicas](sparse-modular-arrays.md), and the angular pattern is the
  same in the near and far field. Designed once, offline.
- **STA** (sum-rate thinning) maximises the RZF sum rate of the users present, from their ranges and angles after beam training.
  Re-run when users move.

Both are combinatorial: choosing 30 of 318 free elements has about $10^{42}$ options. Particle swarm optimisation works on a
continuous priority per element and switches on the highest-priority ones.

<div class="nf-demo" data-demo="c-thin"></div>

Things to try (320 elements at λ/2, 32 on, 30 particles):

- **Before running.** A random thinning already has no grating lobes, with a worst peak sidelobe of −7 dB over the three
  steering angles. The uniform sparse array (every tenth element, 5λ) has full grating lobes every 0.2 in sin θ: −0.5 dB.
- **Run PSO.** The worst-case peak sidelobe falls to about −10 dB in 100 iterations. All three layouts span the same aperture, so
  the mainlobe stays as narrow as the full array's.
- **New random start.** Different seeds converge to different layouts with similar sidelobe levels: the problem has many good
  local optima.

## 3. Results from the paper

At 30 GHz with 16 users between 3.2 and 72.6 m over ±60°: with users along one angle, the full array and a uniform sparse array of
the same aperture give the same sum rate (no range replicas). With users spread in angle, STA reaches about **75 % of the full
array's sum rate with 10 % of the elements**, comparable to a movable array without moving parts; GTA is about 5 % below STA and
needs no run-time optimisation. Sum rate grows almost linearly with users until their number reaches $N_T$, then saturates.

??? note "The maths: PSO for binary layouts"
    Particle $i$ holds priorities $\mathbf x_i \in [0,1]^{N-2}$; its layout $\mathbf b(\mathbf x_i)$ switches on the two edges and
    the $N_T - 2$ largest priorities. Each iteration,

    $$
    \mathbf v_i \leftarrow \omega\mathbf v_i + c_1u_1(\mathbf x_i^{\rm best} - \mathbf x_i) + c_2u_2(\mathbf x^{\rm best} - \mathbf x_i),\qquad
    \mathbf x_i \leftarrow \mathrm{clip}_{[0,1]}(\mathbf x_i + \mathbf v_i),
    $$

    with $\omega = 0.7$, $c_1 = c_2 = 1.5$ and uniform random $u_1, u_2$ (redrawn per entry here). The GTA objective is
    $\max_{u_0}\max_{|u - u_0| > \Delta}|\mathrm{AF}_{\mathbf b}(u - u_0)|^2/N_T^2$ over the steering set; the cost is
    $n_{\rm PSO}\times P\times$ one pattern evaluation.

## Further reading

- A. Hussain et al., "Sparse array design for near-field MU-MIMO: reconfigurable array thinning approach," *IEEE Wireless Commun. Lett.*, 2026.
- A. T. Moffet, "Minimum-redundancy linear arrays," *IEEE Trans. Antennas Propag.*, vol. 16, no. 2, 1968.
- P. Pal and P. P. Vaidyanathan, "Nested arrays: a novel approach to array processing with enhanced degrees of freedom," *IEEE Trans. Signal Process.*, vol. 58, no. 8, 2010.
- L. Zhu, W. Ma and R. Zhang, "Movable antennas for wireless communication: opportunities and challenges," *IEEE Commun. Mag.*, 2024.

---

:octicons-arrow-left-24: [Sparse and Modular Arrays: Grating Lobes in Angle and Range](sparse-modular-arrays.md) &nbsp;·&nbsp; [Array Geometry: ULA, URA and Circular Arrays](array-geometries.md) :octicons-arrow-right-24:
