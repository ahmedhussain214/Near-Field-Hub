---
title: "Angle–Doppler Imaging with Large Apertures"
description: "In the near field, a moving object produces a different Doppler shift at every element of a large array. That Doppler signature can be used to form images, even without phase coherence."
---

# Angle–Doppler Imaging with Large Apertures

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - Why **Doppler varies across a large aperture** in the near field
    - How that Doppler signature encodes **position**, and how to turn it into an **image**
    - Doppler-only (non-coherent) versus coherent imaging, and what each needs

    **Assumes:** [ISAR](isar.md), [Near-Field Imaging](near-field-imaging.md).

---

## 1. One object, many Doppler shifts

The Doppler shift of a moving reflector depends on the angle between its velocity and the line of sight:

$$
f_D = \frac{2}{\lambda}\,\mathbf v\cdot\hat{\mathbf u},
$$

where $\hat{\mathbf u}$ is the unit vector from the reflector towards the receiver. A small radar has one line of sight, so it
measures one Doppler shift: the radial velocity.

A **large aperture in the near field** has a different line of sight from every element. Seen from the left end of a 1 m array,
an object 5 m away is in a different direction than seen from the right end, so **each element measures a different Doppler
shift**. The Doppler shift across the array forms a curve, and the shape of that curve depends on where the object is.

That is the same principle as [ISAR](isar.md), turned around: in ISAR one radar sees a rotating object and Doppler varies across
the **object**; here a moving object is seen by many elements and Doppler varies across the **aperture**. Both give angular
diversity, and both can be turned into an image.

<div class="nf-demo" data-demo="angle-doppler"></div>

Things to try:

- **Close (a few metres).** Each scatterer traces its own line in the Doppler-vs-element map, and the image on the right puts each
  scatterer where it belongs, from Doppler alone. Cross-range comes from where the line crosses zero Doppler and is sharp; range
  comes from the line's slope, which changes slowly with distance, so it is coarser. That is why each spot is stretched towards the array.
- **Far (hundreds of metres).** The curves become vertical lines, the same Doppler at every element. The image collapses to a single
  smear: in the far field, Doppler says nothing about position across the beam.
- **Direction of motion.** Motion parallel to the array (0°) gives the strongest variation. Motion straight towards it (90°) gives the
  weakest at broadside, because the radial direction then changes little across the array.
- **CPI.** A longer observation sharpens each Doppler line (resolution 1/T), and the image sharpens with it, as long as the object
  moves little compared with the resolution during that time.
- **Coherent.** Adding the phase across elements makes the image much sharper; it also needs a calibrated, phase-synchronised array,
  and a sparse array then produces grating lobes.

??? note "The maths: Doppler signature and the image"
    For element $n$ at $\mathbf a_n$ and a scatterer at $\mathbf p$ moving with velocity $\mathbf v$:

    $$
    f_n(\mathbf p) = -\frac{2}{\lambda}\,\mathbf v\cdot\frac{\mathbf p - \mathbf a_n}{\lVert\mathbf p - \mathbf a_n\rVert}.
    $$

    For an array along $x$, motion along $x$ and a scatterer at $(x_0, r)$, this is approximately
    $f_n \approx \frac{2v}{\lambda}\,\frac{a_n - x_0}{r}$: the Doppler varies **linearly** across the array with a slope $\propto 1/r$,
    and is zero at the element facing the scatterer. Over an aperture $D$ the spread is $\Delta f \approx 2vD/(\lambda r)$; with a
    Doppler resolution of $1/T$, the number of resolvable Doppler cells is $2vDT/(\lambda r)$, which falls as $1/r$.

    With the observed spectra $S_n(f)$, the demo forms

    $$
    I_\text{nc}(\mathbf p) = \sum_n \big|S_n\big(f_n(\mathbf p)\big)\big|, \qquad
    I_\text{c}(\mathbf p) = \Big|\sum_n S_n\big(f_n(\mathbf p)\big)\,e^{+j2kR_n(\mathbf p)}\Big|.
    $$

    The non-coherent image needs only each element's **own** Doppler spectrum, so the elements need a common frequency reference but
    not a common phase. The coherent image adds the across-aperture phase and reaches the full near-field resolution.

## 2. Why this is attractive

- **Narrowband.** The signal can be a single tone or a communication pilot; no wide bandwidth is needed for 2D localisation.
- **Loose synchronisation.** The Doppler-only image works when elements, or even separate access points, are not phase-locked.
  This suits distributed apertures and cell-free networks.
- **Moving targets stand out.** Static clutter sits at zero Doppler at every element and is easy to remove.
- **Velocity comes too.** The Doppler curve depends on the velocity vector, so position and full 2D velocity can be estimated together.
  A small radar only measures the radial component.

The assumptions to keep in mind: the object should move rigidly with a roughly known or estimable velocity, and it should not
move through a resolution cell during the CPI. Otherwise the curves blur and the image smears, as in ISAR without motion compensation.

## Further reading

- See the relevant section of the [reading list](../../papers.md).
