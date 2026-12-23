---
title: "OAM Myths and Facts"
description: "Twelve common claims about OAM in radio, from 'infinite channels' to 'robust to misalignment': click each to see whether it is a myth, a fact or partly true, and why."
---

# OAM Myths and Facts

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - Twelve claims about radio OAM, **myth or fact**
    - Where OAM genuinely helps: **fixed short links, analogue FFT processing, rotational Doppler sensing**
    - Where it does not: **range, misalignment, multipath**

    **Assumes:** [OAM Versus MIMO: Capacity, Distance and Alignment](oam-vs-mimo-capacity.md).

---

## 1. Test yourself

OAM attracted bold claims when it reached radio around 2010. Most were resolved by the observations of this series: the number
of useful modes is set by the apertures and the distance, and between circular arrays OAM is a particular MIMO scheme. Click a
card to reveal the verdict.

<div class="nf-demo" data-demo="w-myths"></div>

## 2. The short version

- **Myths:** unlimited channels, a dimension beyond MIMO, long-range multiplexing, robustness to misalignment, benefit from
  multipath.
- **Facts:** high modes diverge, very high rates over short aligned links, cheap fixed FFT processing, rotational Doppler for
  sensing spinning targets, a natural fit for the near field.
- **Partly true:** "no CSI needed" (only while perfectly aligned); "radio OAM is like optical OAM" (same helix, different
  physics of detection and aperture).

??? note "The maths: degrees of freedom between two apertures"
    For two apertures of areas $A_t$, $A_r$ facing each other at distance d, the number of well-coupled orthogonal channels is
    about $A_tA_r/(\lambda d)^2$ (Miller). For circular apertures of radii a and b this is $\approx (\pi ab/\lambda d)^2 = (kab/2d)^2$
    in two dimensions, the square of the per-dimension count kab/d. OAM modes span the azimuthal part; radial modes (and
    polarisation) the rest. No choice of mode set can exceed this count.

**Related:** [MIMO Radar and the Virtual Array](../sensing/mimo-radar.md)

## Further reading

- O. Edfors and A. J. Johansson, "Is orbital angular momentum (OAM) based radio communication an unexploited area?," *IEEE Trans. Antennas Propag.*, vol. 60, no. 2, 2012.
- M. Tamagnone, C. Craeye and J. Perruisseau-Carrier, "Comment on 'Encoding many channels on the same frequency through radio vorticity: first experimental test'," *New J. Phys.*, vol. 14, 118001, 2012.
- Y. Yan et al., "High-capacity millimetre-wave communications with orbital angular momentum multiplexing," *Nat. Commun.*, vol. 5, 4876, 2014.
- M. P. J. Lavery, F. C. Speirits, S. M. Barnett and M. J. Padgett, "Detection of a spinning object using light's orbital angular momentum," *Science*, vol. 341, no. 6145, 2013.
- D. A. B. Miller, "Communicating with waves between volumes: evaluating orthogonal spatial channels and limits on coupling strengths," *Appl. Opt.*, vol. 39, no. 11, 2000.

---

:octicons-arrow-left-24: [OAM Versus MIMO: Capacity, Distance and Alignment](oam-vs-mimo-capacity.md)
