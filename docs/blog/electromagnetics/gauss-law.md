---
title: "Gauss's Law"
description: "Electric field lines start and end on charges: the flux through any closed surface equals the enclosed charge divided by epsilon_0. With an interactive demo."
---

# Gauss's Law

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - Gauss's law in words, pictures and equations
    - **Flux**: counting field lines through a closed surface
    - Using the law to find the field of a point charge, and what it means for antennas

    **Assumes:** [Maxwell's Equations at a Glance](maxwell-equations.md).

---

## 1. The idea

Picture electric field lines as threads that come out of positive charges and go into negative charges. Draw any
closed surface (a balloon) around some region. Count the threads that leave it and subtract the threads that enter.
**Gauss's law says this net count depends only on the charge inside.** Charges outside send threads in one side and out
the other, so they add nothing.

$$
\oint_S \mathbf{E}\cdot d\mathbf{A} \;=\; \frac{Q_{\text{enc}}}{\varepsilon_0}
\qquad\Longleftrightarrow\qquad
\nabla\cdot\mathbf{E} = \frac{\rho}{\varepsilon_0}.
$$

- $\oint_S \mathbf{E}\cdot d\mathbf{A}$ is the **electric flux**: the outward normal component of $\mathbf{E}$, added up over the
  whole closed surface $S$.
- $Q_{\text{enc}}$ is the total charge inside $S$; $\varepsilon_0$ sets the units.
- The differential form says the same thing at a point: field lines **diverge** from wherever there is charge density $\rho$.

## 2. Try it

Drag the charges and the dashed surface, and change its size. The arrows on the surface show the outward (red) or
inward (blue) field. However the field looks, the net flux always equals the charge inside.

<div class="nf-demo" data-demo="gauss-e"></div>

Things to notice:

1. Move the surface so that it encloses no charge. Field lines still cross it, but every line that enters also leaves:
   the net flux is zero.
2. Enclose the $+2$ and $-1$ charges together. The flux equals $+1$, even though the field on the surface is very uneven.
3. The law does not say the field is the same everywhere on the surface. It only fixes the **total**.

??? note "About the demo"
    The demo shows a 2D slice through long **line charges**, whose field falls as $1/r$. For this geometry the flux
    through a closed curve is exactly $2\pi$ times the enclosed charge (per unit length), which is Gauss's law in 2D.
    Point charges in 3D obey the same law with a closed surface.

## 3. Using it: the field of a point charge

When the charge distribution is symmetric, Gauss's law gives the field almost for free. Around a point charge $q$ take a
sphere of radius $r$. By symmetry $\mathbf{E}$ points outward and has the same size everywhere on the sphere, so the flux is
$E\cdot 4\pi r^2$. Setting this equal to $q/\varepsilon_0$:

$$
E = \frac{q}{4\pi\varepsilon_0 r^2}.
$$

This is **Coulomb's law**, recovered from Gauss's law. The $1/r^2$ fall-off is simply the same flux spread over a sphere
whose area grows as $r^2$.

## 4. Why it matters for antennas

- The charges that pile up at the ends of an antenna create a strong, **quasi-static** electric field close to it, just
  like a pair of static charges. This field falls off as $1/r^3$ (a dipole) and stores energy rather than radiating it.
  It is the main part of the **reactive near field** (see [Near and Far Field](near-and-far-field.md)).
- Gauss's law also gives boundary conditions on conductors: the normal component of $\mathbf{E}$ at a metal surface is set
  by the surface charge, which is how currents and charges on an antenna shape its field.

## 5. Key takeaways

- Net electric flux out of any closed surface = enclosed charge / $\varepsilon_0$.
- Charges outside the surface contribute nothing to the net flux.
- With symmetry, the law gives fields directly, such as Coulomb's $1/r^2$ law.

**Next:** [Gauss's Law for Magnetism](gauss-law-magnetism.md).
