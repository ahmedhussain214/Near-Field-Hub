---
title: "Near-Field Localization Accuracy"
description: "How accurately one array can locate a user: Cramér–Rao bounds versus distance, the role of aperture, frequency and bandwidth, and error ellipses across a room."
---

# Near-Field Localization Accuracy

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - **Cramér–Rao bounds** for range and cross-range from a single array
    - The $r$ and $r^2$ laws, and where bandwidth takes over
    - **Error ellipses** across a room

    **Assumes:** [Single-Anchor Localization](near-field-single-anchor.md).

---

## 1. Two scaling laws

For a single array of size $D$ and a narrowband pilot:

- **Cross-range** (angle × distance) error grows **linearly** with distance: $\sigma_\perp \propto \lambda r/D$.
- **Range** error, which comes only from curvature, grows with the **square** of distance: $\sigma_r \propto \lambda (r/D)^2$.

Close to the array both are tiny. Further away, range degrades much faster, and beyond roughly a tenth of $2D^2/\lambda$ it
becomes useless. **Bandwidth** adds independent range information from delay, which does not degrade with distance; so in
practice the two combine: curvature dominates near the array, bandwidth beyond it.

<div class="nf-demo" data-demo="nf-crb"></div>

Things to try:

- **Bandwidth 0 → 100 MHz.** The range curve flattens far from the array (delay information), while close in, curvature remains better.
- **Angle 60°.** The array looks shorter from the side (by cos θ), so both bounds grow and the ellipses rotate.
- **Ellipse map.** Near the array, ellipses are small and round; far away they become long and point at the array.

??? note "The maths: the Fisher information with an unknown gain"
    For $\mathbf y = g\,\mathbf a(\mathbf p) + \mathbf w$ with complex white noise of variance $\sigma^2$, unknown $g$ and
    $\mathbf D = [\partial\mathbf a/\partial x,\ \partial\mathbf a/\partial y]$, the Fisher information on $\mathbf p$ is

    $$
    \mathbf J = \frac{2|g|^2}{\sigma^2}\,\Re\big\{\mathbf D^\mathsf H\mathbf P_\mathbf a^\perp\mathbf D\big\},\qquad
    \mathbf P_\mathbf a^\perp = \mathbf I - \frac{\mathbf a\mathbf a^\mathsf H}{\mathbf a^\mathsf H\mathbf a},
    $$

    and the bound is $\operatorname{cov}(\hat{\mathbf p}) \succeq \mathbf J^{-1}$. The projection removes the part of the
    position information that a change in the unknown gain could mimic. With bandwidth $B$ (flat spectrum), an extra term
    $\tfrac{2|g|^2}{\sigma^2}\big(\tfrac{2\pi B}{\sqrt{12}\,c}\big)^2\sum_n\nabla R_n\nabla R_n^\mathsf T$ adds delay information.
    The demo evaluates both numerically.

## 2. Design takeaways

- **Accuracy ∝ 1/D² in range**: doubling the aperture improves range accuracy fourfold, cross-range twofold.
- **Higher frequency helps twice**: smaller λ, and more antennas in the same aperture (more coherent gain).
- **Use both**: wideband pilots and curvature are complementary; a joint estimator gets the best of each at every distance.
- **Bounds are not estimators**: reaching them needs calibrated hardware, an accurate model and enough SNR to avoid outliers.

## Further reading

- A. Guerra, F. Guidi and D. Dardari, "Single-anchor localization and orientation performance limits using massive arrays: MIMO vs. beamforming,"
  *IEEE Trans. Wireless Communications*, vol. 17, no. 8, 2018.
