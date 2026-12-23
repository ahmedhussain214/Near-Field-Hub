---
title: "Self-Healing: Beams That Reform Behind Obstacles"
description: "Block the centre of a Bessel beam and it reforms after a short shadow, fed by the conical waves from its outer rings. A Gaussian beam cannot."
---

# Self-Healing: Beams That Reform Behind Obstacles

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - Why a Bessel core **refills itself** behind an obstacle
    - Shadow length **≈ r_obstacle / tan α**
    - Self-healing for links that suffer **partial blockage**

    **Assumes:** [Bessel Beams: A Core That Does Not Spread](bessel-beams.md).

---

## 1. The core is fed from the side

In a Bessel beam, the energy at the core at distance z did not travel along the axis: it arrived on a cone from the ring of the
aperture at radius $z\tan\alpha$. An obstacle on the axis blocks the rays that pass through it, but rays arriving later come
from rings further out and **miss the obstacle**. After a shadow of length

$$
z_{\rm shadow} \approx \frac{r_{\rm obs}}{\tan\alpha}
$$

the core is rebuilt. A Gaussian beam's centre is fed from straight behind, so once it is blocked only slow diffraction from the
edges can fill the hole.

<div class="nf-demo" data-demo="w-heal"></div>

Things to try (30 GHz, α = 5°, obstacle 4 cm at 0.8 m):

- **Bessel.** Predicted shadow 46 cm. About 70 cm behind the obstacle the core is back to 65 % of its unobstructed intensity.
- **Gaussian.** The centre stays dark much longer; the obstacle casts a real shadow.
- **Larger obstacle (10 cm).** The shadow grows proportionally, and if the obstacle covers too much of the cone the core never
  fully recovers before the Bessel zone ends.

## 2. What it buys a link

At mmWave and THz, small blockers (a hand, a pole, a person's head) can cut a narrow pencil beam completely. A Bessel beam
reaches the receiver along many paths on a cone, so a blocker that is small compared with the cone costs a little power instead
of the whole link. Experiments at THz frequencies have demonstrated data links that keep running behind such obstacles.

??? note "The maths: blocking the angular spectrum"
    Multiplying the field at $z_0$ by an opaque disc removes a small region of the transverse plane but leaves the angular
    spectrum almost unchanged (the disc's own spectrum is broad and weak). Propagating further, the remaining spectrum,
    still concentrated on the ring $k_r = k\sin\alpha$, rebuilds the $J_0$ pattern, apart from the conical "shadow" whose
    geometric extent is $r_{\rm obs}/\tan\alpha$.

**Related:** [How Each Helps the Other: Sensing-Assisted Communication and Beyond](../isac/sensing-assisted-communication.md)

## Further reading

- Z. Bouchal, J. Wagner and M. Chlup, "Self-reconstruction of a distorted nondiffracting beam," *Opt. Commun.*, vol. 151, 1998.
- D. McGloin and K. Dholakia, "Bessel beams: diffraction in a new light," *Contemp. Phys.*, vol. 46, no. 1, 2005.
- I. V. A. K. Reddy, D. Bodet, A. Singh, V. Petrov, C. Liberale and J. M. Jornet, "Ultrabroadband terahertz-band communications with self-healing Bessel beams," *Commun. Eng.*, vol. 2, 2023.

---

:octicons-arrow-left-24: [Bessel Beams: A Core That Does Not Spread](bessel-beams.md) &nbsp;·&nbsp; [Airy Beams: Bending Without Steering](airy-beams.md) :octicons-arrow-right-24:
