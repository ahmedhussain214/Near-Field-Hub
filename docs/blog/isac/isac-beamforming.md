---
title: "One Beam, Two Jobs: Pointing at Users, Illuminating Targets"
description: "Communication beams lock on users; radar beams cover targets. The ISAC beam that weighs both, its pattern, and the rate–illumination trade-off."
---

# One Beam, Two Jobs: Pointing at Users, Illuminating Targets

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - Comm wants power **on the user**, radar **on the target** (or over a sector)
    - The weighted beam: principal eigenvector of **ρ a_t a_tᴴ + (1 − ρ) a_u a_uᴴ**
    - The Pareto front; when **one beam serves both** for free

    **Assumes:** [Known Channel or Known Data: Two Water-Fillings](known-vs-unknown.md).

---

## 1. Where should the energy go?

A communication beam concentrates power on the user: the array gain N raises the SNR by N. A radar beam concentrates power on
the target (tracking) or spreads it over a sector (search). With one array and one beam, the ISAC transmitter must decide how
to share. The simplest principled answer maximises a weighted sum of the two powers,

$$
\max_{\|\mathbf w\| = 1}\ \rho\,|\mathbf a_t^H\mathbf w|^2 + (1-\rho)\,|\mathbf a_u^H\mathbf w|^2 ,
$$

whose solution is the principal eigenvector of $\rho\mathbf a_t\mathbf a_t^H + (1-\rho)\mathbf a_u\mathbf a_u^H$: a beam with a
lobe on each, sized by ρ.

<div class="nf-demo" data-demo="i-beam"></div>

Things to try (16 antennas, user at −20°, target at +30°):

- **ρ = 0.5.** Two lobes. The target receives 52 % of a dedicated radar beam's power; the user's rate falls from 4.09 to
  3.23 b/s/Hz. Both are better than alternating between two pure beams (dashed line).
- **Move the target to −17°.** It falls inside the user's main lobe: one beam serves both and the trade-off almost vanishes.
- **N = 64.** Narrower beams separate the two directions more cleanly, so splitting costs each function less of its share.

## 2. Beyond one beam

Real designs add a **dedicated sensing stream** (extra beams carrying radar-only signals, which a capable user can cancel),
shape the beam to cover a **sector** rather than a point, or minimise the **Cramér–Rao bound** on the target angle instead of
maximising power towards it. All of them trade the same two quantities, and all their fronts curve above time sharing for the
same reason as here: a shared beam reuses energy that a switched system would waste.

??? note "The maths: CRB-optimal ISAC beamforming"
    With transmit covariance $\mathbf R_x$, the CRB on a target angle θ is inversely proportional to
    $\mathrm{tr}(\dot{\mathbf A}^H\dot{\mathbf A}\mathbf R_x) - |\mathrm{tr}(\mathbf A^H\dot{\mathbf A}\mathbf R_x)|^2/\mathrm{tr}(\mathbf A^H\mathbf A\mathbf R_x)$
    with $\mathbf A = \mathbf b(\theta)\mathbf a^H(\theta)$. Minimising it subject to per-user SINR constraints is a semidefinite
    program after relaxation, and the relaxation is tight for the cases studied by Liu et al.: the optimum uses one beam per user
    plus at most one extra sensing beam.

**Related:** [Precoding in a 2×2 Toy: Reading the Effective Channel](../communication/precoding-toy.md) · [Meeting SINR Targets with Minimum Power](../communication/sinr-targets.md)

## Further reading

- F. Liu, L. Zhou, C. Masouros, A. Li, W. Luo and A. Petropulu, "Toward dual-functional radar-communication systems: optimal waveform design," *IEEE Trans. Signal Process.*, vol. 66, no. 16, 2018.
- F. Liu, Y.-F. Liu, A. Li, C. Masouros and Y. C. Eldar, "Cramér-Rao bound optimization for joint radar-communication beamforming," *IEEE Trans. Signal Process.*, vol. 70, 2022.
- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.

---

:octicons-arrow-left-24: [Known Channel or Known Data: Two Water-Fillings](known-vs-unknown.md) &nbsp;·&nbsp; [Duty Cycle and Full Duplex: Listening While Transmitting](full-duplex-duty-cycle.md) :octicons-arrow-right-24:
