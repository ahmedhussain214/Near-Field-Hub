---
title: "Visibility Regions: When Users See Only Part of the Array"
description: "Spatial non-stationarity in extra-large arrays: blockers and geometry make each user visible to only part of the aperture. What that does to array gain, interference and processing."
---

# Visibility Regions: When Users See Only Part of the Array

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Spatial non-stationarity**: different parts of a large array see different channels
    - The **visibility region** (VR) of a user: the antennas that receive it
    - Array gain and channel hardening scale with the VR, not with N
    - Overlapping and disjoint VRs; processing only the VR

    **Assumes:** [Near-Field Boundaries at a Glance](regions-and-boundaries.md), [Channel Hardening](channel-hardening.md).

---

## 1. One array, many channels

Massive-MIMO theory (Part 4) assumed **spatial stationarity**: every antenna sees the same propagation environment, only with
different phases. That holds for compact panels. De Carvalho et al. distinguish two regimes as arrays grow. In the large-scale
regime, with apertures of about fifty wavelengths, a user still sees the whole array, but different parts of it receive the same
paths with different power. In the **extra-large** regime, a user sees only **a portion of the array**: walls, people, vehicles
or the array's own size put some antennas in shadow, and different sections may even see entirely different paths.

The set of antennas through which a user's (or a path's) energy arrives is its **visibility region** (VR). Near-field effects
and VRs come together: both appear because the aperture is large compared with the distances in the scene.

## 2. See it

<div class="nf-demo" data-demo="c-vr"></div>

Things to try (512 antennas at 28 GHz, D = 2.74 m, users 4 m away):

- **Defaults.** A 0.8 m blocker half-way splits the array: A sees 43 %, B 54 %, and no antenna sees both. A's array gain drops by
  3.7 dB, because array gain scales with the VR size. The sum rate falls from 24.5 to 22.5 bit/s/Hz.
- **Blocker width 0.** Every antenna sees both users: the stationary case.
- **Move the blocker between the array and one user** (centre 0, width 2 m, distance 30 %, user A at 0). A disappears entirely
  (no antenna sees it), and B keeps only a small part of the array: without reflections, a blocked line-of-sight user is lost.
- **Distance.** Move the users closer: the shadow on the array grows, because the blocker subtends a larger part of it.

In line of sight, two near-field users at different positions are already almost orthogonal (overlap ≈ 10⁻⁵ here), so the VRs
mostly cost array gain. In scattered channels the picture is richer.

## 3. What changes

| | Stationary array | With visibility regions |
|---|---|---|
| Array gain of user k | ∝ N | ∝ \|VR_k\| |
| Channel hardening | variance ∝ 1/N | variance ∝ 1/\|VR_k\|: weaker |
| Interference between users k, j | spread over all N | only through the overlap VR_k ∩ VR_j |
| Processing | every antenna, centrally | only the antennas in each VR, locally |

Ali, de Carvalho and Heath showed that the multiuser performance depends on how the VRs overlap: users with disjoint VRs interfere
little even with simple conjugate beamforming, while users crowded into the same region of the array behave like users of a
smaller array, so favourable and unfavourable VR configurations exist. Amiri et al. used VRs to cut receiver complexity: each
user is detected from its own VR only, with local processing at subarrays instead of one central processor. Stationary models
therefore overestimate the gain of an extra-large array, and channel estimation must find each user's VR as well as its
channel. Detecting VRs and locating users in angle and range go together, which links this post back to the
[polar codebook](polar-codebook.md) and [near-field estimation](near-field-channel-estimation.md).

??? note "The maths: a VR channel model"
    With a binary mask $\mathbf m_k \in \{0,1\}^N$ marking user k's VR, the channel is $\mathbf h_k = \mathbf m_k \odot \mathbf g_k$,
    where $\mathbf g_k$ is the stationary channel (line of sight with spherical wavefronts, or scattered). With i.i.d. scattered
    entries of unit variance, $\mathbb E\|\mathbf h_k\|^2 = |\mathrm{VR}_k|$ and
    $\mathrm{Var}\big(\|\mathbf h_k\|^2/\mathbb E\|\mathbf h_k\|^2\big) = 1/|\mathrm{VR}_k|$, while
    $\mathbb E|\mathbf h_k^{\mathsf H}\mathbf h_j|^2 = |\mathrm{VR}_k\cap\mathrm{VR}_j|$: interference only through shared antennas.
    In the demo each mask comes from geometry: antenna n belongs to the VR if the straight line from it to the user does not cross
    the blocker.

## Further reading

- E. De Carvalho, A. Ali, A. Amiri, M. Angjelichinoski and R. W. Heath Jr., "Non-stationarities in extra-large-scale massive MIMO," *IEEE Wireless Commun.*, vol. 27, no. 4, 2020. [arXiv:1903.03085](https://arxiv.org/abs/1903.03085)
- A. Ali, E. de Carvalho and R. W. Heath Jr., "Linear receivers in non-stationary massive MIMO channels with visibility regions," *IEEE Wireless Commun. Lett.*, 2019. [arXiv:1810.09907](https://arxiv.org/abs/1810.09907)
- A. Amiri, M. Angjelichinoski, E. de Carvalho and R. W. Heath Jr., "Extremely large aperture massive MIMO: low complexity receiver architectures," *Proc. IEEE Globecom Workshops*, 2018. [arXiv:1810.02092](https://arxiv.org/abs/1810.02092)
- Z. Wang et al., "A tutorial on extremely large-scale MIMO for 6G: fundamentals, signal processing, and applications," *IEEE Commun. Surveys Tuts.*, 2024. [arXiv:2307.07340](https://arxiv.org/abs/2307.07340)

---

:octicons-arrow-left-24: [Wideband Hybrid Arrays: Beam Split and How Many RF Chains](wideband.md) &nbsp;·&nbsp; [Precoding in a 2×2 Toy: Reading the Effective Channel](precoding-toy.md) :octicons-arrow-right-24:
