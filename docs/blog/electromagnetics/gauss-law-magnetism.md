---
title: "Gauss's Law for Magnetism"
description: "There are no magnetic charges: magnetic field lines always close on themselves and the net flux through any closed surface is zero. With an interactive demo."
---

# Gauss's Law for Magnetism

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - Why magnetic field lines never start or end
    - Zero net magnetic flux through any closed surface
    - What this means for the fields of an antenna

    **Assumes:** [Gauss's Law](gauss-law.md).

---

## 1. The idea

Electric field lines start on positive charges and end on negative ones. Magnetic field lines have nowhere to start or
end, because **no magnetic charge (monopole) has ever been found**. Cut a bar magnet in half and you get two smaller
magnets, each with a north and a south pole. Magnetic field lines therefore always form **closed loops**.

The consequence: whatever closed surface you draw, every magnetic field line that enters it must also leave it. The net
flux is zero:

$$
\oint_S \mathbf{B}\cdot d\mathbf{A} \;=\; 0
\qquad\Longleftrightarrow\qquad
\nabla\cdot\mathbf{B} = 0.
$$

Compare with [Gauss's law](gauss-law.md): the right-hand side, which was the enclosed charge, is now always zero.

## 2. Try it

The demo shows the cross-section of a current loop: current comes out of the page at ⊙ and goes back in at ⊗. Drag the
dashed surface anywhere, including around one of the wires, and change its size.

<div class="nf-demo" data-demo="gauss-b"></div>

Things to notice:

1. Around a single wire, field lines circle the wire. They cross the surface going out on one side and in on the other.
2. Between the two wires the field is strong, yet the net flux is still zero.
3. The amounts of flux leaving and entering change as you move the surface, but they always cancel.

## 3. What it means

- **Field lines are closed loops**, or they extend to infinity. A magnetic field pattern never has a "source point".
- The magnetic field can always be written as the curl of a vector potential, $\mathbf{B} = \nabla\times\mathbf{A}$. Antenna
  theory uses this constantly: you first find $\mathbf{A}$ from the antenna current, then get $\mathbf{B}$ and $\mathbf{E}$ from it.
- The flux through a surface bounded by a loop depends only on the loop, not on which surface you choose. That is what makes
  "the flux through a coil" in [Faraday's law](faraday-law.md) well defined.

!!! info "Magnetic currents in antenna theory"
    Antenna textbooks sometimes use fictitious **magnetic currents** $\mathbf{M}$ (for example, to model slots and apertures).
    They are a mathematical convenience based on the equivalence principle, not real magnetic charges; physical fields still
    satisfy $\nabla\cdot\mathbf{B} = 0$.

## 4. Key takeaways

- There are no magnetic charges, so magnetic field lines always close.
- The net magnetic flux through any closed surface is zero.
- This lets us write $\mathbf{B} = \nabla\times\mathbf{A}$, the starting point of antenna radiation calculations.

**Next:** [Faraday's Law](faraday-law.md).
