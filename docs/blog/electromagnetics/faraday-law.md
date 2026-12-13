---
title: "Faraday's Law"
description: "A changing magnetic flux creates a circulating electric field and an induced voltage, EMF = -dPhi/dt. With an interactive demo of a magnet moving through a coil."
---

# Faraday's Law

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - Induction: a **changing** magnetic flux creates an electric field
    - The minus sign (Lenz's law)
    - Why this is half of what makes electromagnetic waves possible

    **Assumes:** [Gauss's Law for Magnetism](gauss-law-magnetism.md).

---

## 1. The idea

In 1831 Michael Faraday found that moving a magnet near a coil of wire makes a current flow in the coil, but **only while
the magnet is moving**. A strong magnet held still does nothing. What matters is how fast the magnetic flux through the
coil changes.

$$
\mathcal{E} \;=\; \oint_C \mathbf{E}\cdot d\mathbf{l} \;=\; -\frac{d\Phi_B}{dt},
\qquad \Phi_B = \int_S \mathbf{B}\cdot d\mathbf{A}
\qquad\Longleftrightarrow\qquad
\nabla\times\mathbf{E} = -\frac{\partial\mathbf{B}}{\partial t}.
$$

- $\Phi_B$ is the **magnetic flux** through a surface $S$ bounded by the loop $C$.
- $\mathcal{E}$, the **electromotive force** (EMF), is the voltage you would measure around the loop.
- The differential form says that wherever $\mathbf{B}$ is changing, the electric field **swirls** (has curl), even in empty
  space with no wire at all.

## 2. Try it

The magnet moves back and forth through the coil. The plots show the flux through the coil and the induced voltage.
Change the speed.

<div class="nf-demo" data-demo="faraday"></div>

Things to notice:

1. The voltage is zero when the magnet is centred in the coil, where the flux is largest but momentarily not changing.
2. The voltage peaks as the magnet enters or leaves, where the flux changes fastest.
3. Doubling the speed doubles the voltage, because the same change in flux happens in half the time.

## 3. The minus sign: Lenz's law

The induced current always flows so that its own magnetic field **opposes the change** in flux. Push a north pole into a
coil and the coil becomes a north pole facing it, pushing back. This is energy conservation: you must do work to move the
magnet, and that work becomes electrical energy in the coil.

## 4. Why it matters for antennas and waves

- **Receiving antennas:** a passing wave's changing magnetic field induces a voltage in a loop antenna, exactly as in the
  demo. (A wire dipole responds to the wave's electric field, which is itself tied to the magnetic field by this law.)
- **Wave propagation:** in empty space, a changing $\mathbf{B}$ creates a circulating $\mathbf{E}$. Together with the
  [Ampère–Maxwell law](ampere-maxwell-law.md), where a changing $\mathbf{E}$ creates a circulating $\mathbf{B}$, this closes the loop
  that lets fields sustain each other and travel as a wave.
- **Inductive near-field coupling:** wireless charging and NFC tags couple two coils through the **magnetic near field**.
  That coupling is Faraday induction over very short distances.

## 5. Key takeaways

- A changing magnetic flux induces an EMF: $\mathcal{E} = -d\Phi_B/dt$.
- Only change matters; a constant field induces nothing.
- The induced current opposes the change (Lenz's law).
- In space, a changing $\mathbf{B}$ creates a swirling $\mathbf{E}$, half of the mechanism behind electromagnetic waves.

**Next:** [The Ampère–Maxwell Law](ampere-maxwell-law.md).
