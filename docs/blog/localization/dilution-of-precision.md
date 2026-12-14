---
title: "Geometry and Dilution of Precision"
description: "Why the same measurement noise gives very different position errors depending on where the anchors are. Interactive DOP map for ToA, TDoA and AoA."
---

# Geometry and Dilution of Precision

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 4 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - **Dilution of precision (DOP)**: how geometry amplifies measurement noise
    - Why ToA, TDoA and AoA have very different "good" and "bad" regions
    - How to use DOP to place anchors

---

## 1. Same noise, different errors

Two range circles that cross at right angles pin a point tightly; two circles that just touch leave it free to slide along
both. The measurement noise is identical; only the **geometry** differs. DOP is the factor between them:

$$
\sigma_\text{position} = \text{DOP}\times\sigma_\text{measurement} .
$$

GNSS receivers report it (HDOP, VDOP, GDOP) because it explains most of the variation in accuracy over a day as
satellites move. For anchors indoors, it tells you where to put them.

<div class="nf-demo" data-demo="dop"></div>

Things to try:

- **ToA.** Low DOP everywhere inside the anchor square, rising slowly outside.
- **TDoA.** Similar inside, but outside the anchors it degrades much faster, along the radial direction.
- **AoA.** Error grows with distance from the anchors, and a bad strip appears along the line joining two anchors.
- **Collinear anchors.** Drag all four onto a line: everything on that line becomes poorly determined.

??? note "The maths: DOP from the Jacobian"
    For measurements $\mathbf z = h(\mathbf p) + \mathbf n$ with noise covariance $\sigma^2\mathbf C$, the linearised position
    covariance is $\sigma^2(\mathbf J^\mathsf T\mathbf C^{-1}\mathbf J)^{-1}$ with $\mathbf J = \partial h/\partial\mathbf p$. Then

    $$
    \text{DOP} = \sqrt{\operatorname{tr}\big[(\mathbf J^\mathsf T\mathbf C^{-1}\mathbf J)^{-1}\big]} .
    $$

    For ToA the rows of $\mathbf J$ are unit vectors toward the anchors; for TDoA they are differences of unit vectors (with
    correlated noise); for AoA they are perpendicular unit vectors divided by the distance, which is why AoA error grows with range.

## Further reading

- E. D. Kaplan and C. J. Hegarty (eds.), *Understanding GPS/GNSS: Principles and Applications*, 3rd ed., Artech House, 2017.
