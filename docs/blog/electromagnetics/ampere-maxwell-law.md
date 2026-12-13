---
title: "The Ampère–Maxwell Law"
description: "Currents and changing electric fields create circulating magnetic fields. Maxwell's displacement current, shown with a charging capacitor in an interactive demo."
---

# The Ampère–Maxwell Law

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - Ampère's law: currents create circulating magnetic fields
    - Maxwell's correction, the **displacement current** $\varepsilon_0\,\partial\mathbf{E}/\partial t$
    - Why this one extra term predicts electromagnetic waves

    **Assumes:** [Faraday's Law](faraday-law.md).

---

## 1. Ampère's law

A current in a wire creates a magnetic field that circles the wire. Ampère's law makes this quantitative: add up the
magnetic field around any closed loop and you get the current passing through the loop,

$$
\oint_C \mathbf{B}\cdot d\mathbf{l} = \mu_0 I_{\text{enc}}.
$$

For a long straight wire this gives $B = \mu_0 I/(2\pi r)$, a field that circles the wire and weakens with distance.

## 2. The problem, and Maxwell's fix

Consider a capacitor being charged. Current flows in the wire, but **no charge crosses the gap** between the plates. Take
a loop around the wire. If the surface bounded by the loop is pierced by the wire, Ampère's law gives $\mu_0 I$. Stretch the
same surface so that it passes through the gap instead, and it gives zero. One loop, two answers: the law as written is
inconsistent.

Maxwell noticed that while the capacitor charges, the **electric field in the gap is changing**. He added a term so that a
changing electric field counts as a current, the **displacement current**:

$$
\oint_C \mathbf{B}\cdot d\mathbf{l} = \mu_0 I_{\text{enc}} + \mu_0\varepsilon_0\frac{d}{dt}\int_S \mathbf{E}\cdot d\mathbf{A}
\qquad\Longleftrightarrow\qquad
\nabla\times\mathbf{B} = \mu_0\mathbf{J} + \mu_0\varepsilon_0\frac{\partial\mathbf{E}}{\partial t}.
$$

In the gap, $\varepsilon_0 A\, dE/dt$ equals the current $I$ in the wire at every instant, so both surfaces now give the same
answer.

## 3. Try it

An alternating current charges and discharges the capacitor. Watch the magnetic field rings around the wire and around
the gap, and the plots. Then switch the displacement current off.

<div class="nf-demo" data-demo="ampere"></div>

Things to notice:

1. The electric field in the gap (blue) is a quarter period behind the current. It is largest when the current is zero,
   because the plates are then fully charged.
2. The displacement current (dashed) lies exactly on top of the conduction current. A changing electric field produces the
   same magnetic field as a real current of that size.
3. With the displacement current switched off there would be no magnetic field around the gap, which contradicts the
   field measured there.

## 4. Why it matters: waves

Without Maxwell's term, a magnetic field can only come from a current. With it, a changing electric field in **empty
space** creates a magnetic field. Combine this with [Faraday's law](faraday-law.md), where a changing magnetic field creates an
electric field, and the two can keep regenerating each other with no charges or currents around. That self-sustaining
pattern is an electromagnetic wave, and Maxwell's term is what makes it possible
(see [Electromagnetic Waves from Maxwell](em-waves.md)).

## 5. Key takeaways

- Currents create circulating magnetic fields: $\oint\mathbf{B}\cdot d\mathbf{l} = \mu_0 I$.
- A changing electric field does the same: the displacement current $\varepsilon_0\,\partial\mathbf{E}/\partial t$.
- Maxwell's term makes the equations consistent with charge conservation and predicts electromagnetic waves.

**Next:** [Electromagnetic Waves from Maxwell](em-waves.md).
