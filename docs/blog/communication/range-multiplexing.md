---
title: "Angle Versus Range Multiplexing (LDMA)"
description: "Separating users that share one direction by their distance: how many range bins exist (a handful, inside the EBRD), what zero forcing gains from them, and why angle stays the main resource."
---

# Angle Versus Range Multiplexing (LDMA)

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Co-angular users: impossible to separate in the far field, possible inside the **EBRD**
    - Range bins one **3 dB beam depth** long: only about N/32 of them at broadside
    - Angle bins: up to N; why range multiplexing complements angle multiplexing
    - What a precoder built on plane-wave models loses

    **Assumes:** [The EBRD: Where Beamfocusing Ends](ebrd.md), [Linear Precoding: MRT, ZF and RZF](linear-precoders.md).

---

## 1. Two ways to separate users

[Linear precoders](linear-precoders.md) separate users through the differences between their channel vectors. In the far
field those differences come only from angle: two users in the same direction have the same steering vector and cannot be
separated. In the near field the channel also depends on distance, so co-angular users at different ranges become distinct.
This is **location division multiple access** (LDMA).

How many such users fit? A focused beam is one [3 dB beam depth](ebrd.md) long, and beam depth grows with distance until it
becomes infinite at the EBRD. Tiling the range axis from 2D outward with non-overlapping focal spots gives the number of range
bins:

| Resource | Number of bins for a λ/2 ULA |
|---|---|
| Angle | up to N (one per DFT beam) |
| Range, from 2D to the EBRD, broadside | ≈ N/32 |
| Range at angle θ | shrinks further with cos²θ |

For the 129-element ULA at 15 GHz in the demo, that is **4 range bins against 129 angular directions**.

<div class="nf-demo" data-demo="c-ldma"></div>

Things to try (129 antennas, 15 GHz, D = 1.29 m):

- **4 co-angular users, regularised ZF.** Each user sits in its own range bin; the beams (left) peak on their own user and are
  low on the others. Sum rate 40.2 bit/s/Hz. With precoders built from plane-wave models, the four users look identical and the
  sum collapses to 1.65 bit/s/Hz.
- **Maximum ratio** reaches only 10 bit/s/Hz: the axial sidelobes of focused beams are high (about −10 dB here), so co-angular
  users interfere unless the precoder cancels it.
- **8 users.** Only 4 bins exist; the extra users sit beyond the EBRD in one long beam, and the sum rate drops to 23 bit/s/Hz.
- **θ = 60°.** A single range bin remains; the sum falls to 8.7 bit/s/Hz.
- **Same range, spread in angle (8 users).** 82.7 bit/s/Hz at 0.367 d_F, a distance where plane waves are already a good model:
  angle multiplexing does not need the near field.

## 2. The verdict

Range multiplexing is real but limited. It works close to the array, inside the EBRD, for a few co-angular users, and it needs
interference-cancelling precoders built on near-field channel estimates. Angle remains the primary multiplexing resource; range
adds a few extra users where angle runs out, for example in corridors, stadium rows or along a road. Hussain et al. also show
that the range domain is poorly conditioned: for co-angular users spread from 2D to infinity, the eigenvalues of the channel
covariance collapse after about four, while users spread in angle keep a flat spectrum up to about a hundred.

??? note "The maths: counting range bins"
    The 3 dB focal interval around a focus F spans $|1/r - 1/F| \le 1/\text{EBRD}$ in inverse distance, a width of
    $2/\text{EBRD}$ that does not depend on F. Range bins are therefore equally spaced in $1/r$. From $1/(2D)$ down to 0 they number

    $$
    N_{\rm range} \approx \frac{1/(2D)}{2/\text{EBRD}} = \frac{\text{EBRD}}{4D}
    = \frac{0.144\cdot 2D^2\cos^2\theta/\lambda}{4D} \approx 0.072\,\frac{D}{\lambda}\cos^2\theta
    = \frac{N\cos^2\theta}{28}
    $$

    for a λ/2 ULA ($D = N\lambda/2$); counting only bins whose far edge closes gives about N/32. Angle bins are spaced $2/N$ in
    $\sin\theta$, so a ±60° sector holds about $0.87N$ of them.

## Further reading

- Z. Wu and L. Dai, "Multiple access for near-field communications: SDMA or LDMA?," *IEEE J. Sel. Areas Commun.*, vol. 41, no. 6, 2023.
- A. Hussain et al., "Extending the near-field beamfocusing region: beam pattern control with array topologies," *IEEE Commun. Mag.*
- A. Hussain et al., "Limits of near-field spatial multiplexing: angle versus distance domain," submitted.
- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.

---

:octicons-arrow-left-24: [Near-Field Line-of-Sight MIMO: Rank, Streams and Capacity](capacity.md) &nbsp;·&nbsp; [The Polar Codebook: Sampling Angle and Distance](polar-codebook.md) :octicons-arrow-right-24:
