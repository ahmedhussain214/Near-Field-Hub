---
title: "Particle Filters for Localization"
description: "Tracking with nonlinear, ambiguous measurements: particles, weights and resampling, from a single range to a near-field single anchor. Interactive demo."
---

# Particle Filters for Localization

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - Why Kalman filters struggle with **ambiguous** measurements (rings, mirror points)
    - The **particle filter**: predict, weight, resample
    - How a near-field single anchor (range + angle) collapses the ambiguity

    **Assumes:** [Kalman Filtering](kalman-filter.md).

---

## 1. When the answer has several shapes

One range measurement says "somewhere on this circle"; two ranges give two mirror-image points. A Kalman filter
represents uncertainty as a single Gaussian blob and cannot describe a ring or two separate candidates. A **particle filter**
represents it by a cloud of samples, so any shape is possible.

Each step:

1. **Predict**: move every particle by the known motion (odometry, inertial data), plus noise.
2. **Weight**: give each particle a weight proportional to how well it explains the new radio measurement (its likelihood).
3. **Resample**: when a few particles carry most of the weight, clone them and drop the rest.

<div class="nf-demo" data-demo="pf"></div>

Things to try:

- **One range.** The cloud starts as a ring and slowly shrinks as the target moves: motion plus range over time locates it.
- **Two ranges.** Two blobs, mirror images across the anchors' line; the room boundary or a turn usually decides.
- **Range and angle from one near-field array.** The cloud collapses to one blob almost at once.
- **Noise.** A larger range σ makes the rings thicker and convergence slower.

??? note "The maths: sequential importance resampling"
    The posterior $p(\mathbf x_k\mid\mathbf z_{1:k})$ is approximated by particles $\mathbf x_k^{(i)}$ with weights $w_k^{(i)}$:

    $$
    \mathbf x_k^{(i)} \sim p(\mathbf x_k\mid\mathbf x_{k-1}^{(i)}, \mathbf u_k),\qquad
    w_k^{(i)} \propto w_{k-1}^{(i)}\,p(\mathbf z_k\mid\mathbf x_k^{(i)}),\qquad
    \hat{\mathbf x}_k = \sum_i w_k^{(i)}\mathbf x_k^{(i)} .
    $$

    Resampling is triggered when the effective sample size $1/\sum_i (w^{(i)})^2$ drops below half the number of particles.
    The cost grows with the number of particles, which must grow with the dimension of the state.

## 2. Where particle filters shine

- **Map matching** indoors: walls and floor plans as constraints on particle motion.
- **Few anchors**: a single anchor or intermittent ranges, combined with motion.
- **Multimodal fingerprints**: RSS maps where several places look alike.
- **Hybrid measurements**: ranges, angles, near-field curvature, inertial data and maps in one framework.

## Further reading

- N. J. Gordon, D. J. Salmond and A. F. M. Smith, "Novel approach to nonlinear/non-Gaussian Bayesian state estimation,"
  *IEE Proceedings F*, vol. 140, no. 2, 1993.
- M. S. Arulampalam, S. Maskell, N. Gordon and T. Clapp, "A tutorial on particle filters for online nonlinear/non-Gaussian Bayesian tracking,"
  *IEEE Trans. Signal Processing*, vol. 50, no. 2, 2002.
