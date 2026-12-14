---
title: "Doppler Across the Aperture"
description: "A moving target seen from different points of a large array has a different radial velocity at each element. The Doppler profile across the aperture reveals the target's sideways motion. Interactive demo."
---

# Doppler Across the Aperture

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Why each element of a large array sees a **different Doppler shift**
    - When the spread is **resolvable**: Doppler spread versus Doppler resolution
    - What the profile encodes: **transverse motion** and position

    **Assumes:** [Near-Field Radar: Range from Wavefront Curvature](near-field-radar.md).

---

## 1. One target, many lines of sight

A conventional radar measures only the **radial** velocity: the component along its single line of sight. A target moving
sideways at constant range has zero Doppler and is invisible to Doppler processing.

A large array has many lines of sight. Seen from the left end of a 1 m array, a target 4 m away lies in a slightly different
direction than seen from the right end, so the same sideways motion has a small **approaching** component at one end and a
**receding** component at the other. Each element (monostatic, or each virtual element of a MIMO array) measures

$$
f_n = \frac{2}{\lambda}\,\mathbf v\cdot\hat{\mathbf u}_n,
$$

where $\hat{\mathbf u}_n$ points from the target to element $n$. Across the array, the Doppler shifts form a profile whose
**slope** is set by the transverse velocity.

<div class="nf-demo" data-demo="nf-doppler"></div>

Things to try:

- **Heading 0° (moving across).** The profile is a steep line through zero: purely transverse motion, which a single antenna would not see at all.
- **Heading 90° (approaching).** The profile is almost flat: a radial velocity, the same at every element.
- **Distance.** At 60 m the spread shrinks below the Doppler resolution $1/T$: the array behaves like one antenna again.
- **Observation time.** A longer CPI sharpens the Doppler resolution and keeps the spread resolvable further out, as long as the target stays in one range cell.

For a target at broadside the spread is about $\frac{2}{\lambda}\,v_t\,\frac{D}{r}$: it grows with the aperture and shrinks with
distance, the same $D/r$ that sets angular diversity. The [Imaging](../imaging/angle-doppler-imaging.md) category uses the
same effect to form images from Doppler alone.

??? note "The maths: the Doppler profile near broadside"
    For a target at $(0, r)$ moving with transverse velocity $v_t$ (along the array) and radial velocity $v_r$ (towards it), element $n$ at $x_n$ sees

    $$
    f_n = \frac{2}{\lambda}\,\frac{v_t\, x_n + v_r\, r}{\sqrt{x_n^2 + r^2}} \approx \frac{2}{\lambda}\left(v_r + v_t\,\frac{x_n}{r}\right)
    \quad (|x_n| \ll r).
    $$

    The intercept gives $v_r$ and the slope $2v_t/(\lambda r)$ gives $v_t$, if the range is known.

## Further reading

- The [Angle–Doppler Imaging](../imaging/angle-doppler-imaging.md) post in this site's Imaging category.
- V. C. Chen, *The Micro-Doppler Effect in Radar*, 2nd ed., Artech House, 2019 (Doppler signatures of moving and rotating objects).

---

:octicons-arrow-left-24: [Near-Field Radar: Range from Wavefront Curvature](near-field-radar.md) &nbsp;·&nbsp; [Estimating Transverse Velocity](transverse-velocity.md) :octicons-arrow-right-24:
