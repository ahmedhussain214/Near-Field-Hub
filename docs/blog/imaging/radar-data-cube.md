---
title: "The Radar Data Cube"
description: "Fast time, slow time and channels: how three FFTs turn raw radar samples into range, Doppler and angle. Interactive 77 GHz FMCW data cube."
---

# The Radar Data Cube

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - The three dimensions of raw radar data: **fast time**, **slow time** and **channels**
    - How one FFT along each turns them into **range**, **Doppler** and **angle**
    - Why an "image" is a 2D slice of this cube

    **Assumes:** [Radar Imaging Basics](radar-imaging-basics.md).

---

## 1. Three ways of sampling an echo

A modern radar, such as a 77 GHz automotive FMCW radar, sends a train of identical **chirps** (short frequency sweeps) and
records the echo on several receive antennas. Its raw data naturally form a three-dimensional block:

| Axis | What is sampled | Changes because of | FFT gives |
|---|---|---|---|
| **Fast time** | samples within one chirp (µs) | target **distance**: a farther target gives a higher beat frequency | **range** |
| **Slow time** | one sample per chirp, over many chirps (ms) | target **motion**: the phase advances chirp to chirp | **Doppler** (radial velocity) |
| **Channels** | one sample per antenna | target **direction**: the path length differs across the array | **angle** |

Each axis carries a tone whose frequency encodes one physical quantity, so an FFT along that axis turns the tone into a peak
at the right place. Three FFTs, and every target becomes a bright spot at its (range, velocity, angle).

<div class="nf-demo" data-demo="data-cube"></div>

Things to try:

- **Raw samples.** Choose the raw view: the stripes slope with range (fast time) and with velocity (slow time). Nothing in the raw data looks like an image.
- **Range–Doppler.** Give two targets the same range and different velocities: they stay separate. This is how automotive radar tells a parked car from a moving one.
- **Range–angle.** This is the **image** in the usual sense: a top-down map of the scene. Its angular resolution is poor (8 antennas), which is why imaging radars use [MIMO](mimo-virtual-arrays.md) virtual arrays.

??? note "The maths: the cube and its FFTs"
    For a target at range $r$, radial velocity $v$ and angle $\theta$, sample $s$ of chirp $c$ on antenna $a$ is (after
    dechirping, ignoring constants)

    $$
    x[s,c,a] = \exp\!\Big(j2\pi\Big[\underbrace{\tfrac{2BR}{c_0 N_s}}_{\text{range}}\,s
    + \underbrace{\tfrac{2v T_c}{\lambda}}_{\text{Doppler}}\,c
    + \underbrace{\tfrac{d\sin\theta}{\lambda}}_{\text{angle}}\,a\Big]\Big).
    $$

    It is a 3D complex exponential, so a 3D FFT puts it at a single bin. The resolutions are $\delta_r = c/2B$,
    $\delta_v = \lambda/(2N_cT_c)$ and roughly $2/N_a$ radians in angle at broadside. Windowing (Hann in the demo) trades a
    slightly wider peak for lower side lobes.

## 2. From the cube to an image, and its far-field assumption

The angle FFT assumes the phase changes **linearly** across the antennas, that is, a plane wavefront. For a small automotive
array this holds a few centimetres away. For a large aperture it fails: the phase across the array becomes curved, and the
angle FFT smears the target. That is where [near-field imaging](near-field-imaging.md) replaces the FFT with focusing on each point.

## Further reading

- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014, chapter 1.
