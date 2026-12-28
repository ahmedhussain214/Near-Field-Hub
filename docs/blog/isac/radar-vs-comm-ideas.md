---
title: "Radar Versus Communication: 24 Ideas on Convergence, Divergence and Synergy"
description: "A brainstorm: where radar and communication converge, where they diverge, how they complement each other, and where they trade off, with an explorer to filter the ideas."
---

# Radar Versus Communication: 24 Ideas on Convergence, Divergence and Synergy

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - **24 ideas** across waveforms, time, space, hardware, theory, spectrum and security
    - Four relationships: **converge, diverge, complement, trade off**
    - An interactive explorer to filter them
    - Open questions for research

    **Assumes:** [How Each Helps the Other: Sensing-Assisted Communication and Beyond](sensing-assisted-communication.md).

---

## 1. The four relationships

Radar and communication are two readings of the same physics, so every comparison falls into one of four boxes:

- **Converge:** both want the same thing (bandwidth, arrays, linear hardware), so integration is pure gain.
- **Diverge:** they want opposite things (deterministic vs random, Doppler as signal vs impairment), so integration needs a
  compromise or a new design.
- **Complement:** one function supplies what the other lacks (sensing aligns beams; networks give radars viewpoints).
- **Trade off:** they compete for the same resource (power, time, beams, pilots), so there is a Pareto front.

<div class="nf-demo" data-demo="i-ideas"></div>

## 2. The big picture in one table

| Theme | Radar | Communication | Relationship |
|---|---|---|---|
| Waveform | deterministic, low sidelobes | random, high entropy | **diverge** → deterministic–random trade-off |
| Unknown | the channel | the data | **converge** (duality) |
| Multipath | clutter | diversity | **diverge** |
| Path loss | 1/d⁴ | 1/d² | **diverge** |
| Doppler | measurement | impairment | **diverge**, but complementary |
| Bandwidth, arrays | wanted | wanted | **converge** |
| Power, beams, pilots, time | wanted | wanted | **trade off** |
| Beam alignment, blockage | sees it | suffers from it | **complement** |
| Viewpoints, sync, backhaul | lacks them | has them | **complement** |
| Security | illuminate the target | hide data from it | **trade off** |

## 3. Open questions

- **What is the right common metric?** Rate and CRB live on different scales; sensing mutual information is elegant but does not
  always predict detection or tracking performance.
- **How random can data be?** Constellation shaping that keeps entropy high and kurtosis low is still young.
- **Who owns the echo?** Privacy and regulation of sensing with communication signals are barely defined.
- **Near field:** with extremely large arrays, range becomes resolvable for both functions; the trade-offs of Part 2 acquire a
  distance dimension.
- **Networked ISAC at scale:** synchronisation, data fusion and interference across hundreds of cooperating nodes.

??? note "The maths: why the boxes are not arbitrary"
    Write the received signals as $y_c = \mathbf h^H\mathbf x + n_c$ and $\mathbf y_s = \mathbf G(\boldsymbol\eta)\mathbf x + \mathbf n_s$.
    Convergence happens when a resource improves both $I(\mathbf x; y_c)$ and the Fisher information on $\boldsymbol\eta$
    (bandwidth, aperture, SNR). Divergence happens when the two depend on *different statistics* of $\mathbf x$: the rate on its
    entropy, the sensing error on its second and fourth moments. A trade-off arises when a fixed budget (power, time, degrees of
    freedom) must be split between them; complementarity when the output of one is an input of the other (estimated
    $\boldsymbol\eta$ predicts $\mathbf h$; decoded $\mathbf x$ is a known reference for sensing).

**Related:** [Near-Field Radar: Range from Wavefront Curvature](../sensing/near-field-radar.md) · [Precoding Metrics: Sum Rate, Fairness and Energy Efficiency](../communication/precoding-metrics.md)

## Further reading

- F. Liu, Y. Cui, C. Masouros, J. Xu, T. X. Han, Y. C. Eldar and S. Buzzi, "Integrated sensing and communications: toward dual-functional wireless networks for 6G and beyond," *IEEE J. Sel. Areas Commun.*, vol. 40, no. 6, 2022.
- S. Lu, F. Liu, Y. Li, K. Zhang, H. Huang, J. Zou, X. Li, Y. Dong, F. Dong, J. Zhu, Y. Xiong, W. Yuan, Y. Cui and L. Hanzo, "Integrated sensing and communications: recent advances and ten open challenges," *IEEE Internet Things J.*, vol. 11, no. 11, 2024.
- Y. Xiong, F. Liu, Y. Cui, W. Yuan, T. X. Han and G. Caire, "On the fundamental tradeoff of integrated sensing and communications under Gaussian channels," *IEEE Trans. Inf. Theory*, vol. 69, no. 9, 2023.
- N. Su, F. Liu and C. Masouros, "Secure radar-communication systems with malicious targets: integrating radar, communications and jamming functionalities," *IEEE Trans. Wireless Commun.*, vol. 20, no. 1, 2021.
- A. Liu et al., "A survey on fundamental limits of integrated sensing and communication," *IEEE Commun. Surveys Tuts.*, vol. 24, no. 2, 2022.

---

:octicons-arrow-left-24: [How Each Helps the Other: Sensing-Assisted Communication and Beyond](sensing-assisted-communication.md) &nbsp; · &nbsp; [STAP Lab Simulator](stap-lab-simulator.md) :octicons-arrow-right-24:
