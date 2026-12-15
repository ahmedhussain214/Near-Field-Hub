---
title: "Types of Precoders: Linear, Nonlinear and Hybrid"
description: "A map of downlink precoders: linear (MRT, ZF, RZF), nonlinear (dirty-paper coding, Tomlinson–Harashima, vector perturbation) and hybrid analog–digital architectures."
---

# Types of Precoders: Linear, Nonlinear and Hybrid

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Linear** precoders and their limit
    - **Nonlinear** precoders: dirty-paper coding, Tomlinson–Harashima, vector perturbation
    - **Hybrid** analog–digital precoding: fewer RF chains than antennas
    - When each one makes sense

    **Assumes:** [Linear Precoding: MRT, ZF and RZF](linear-precoders.md).

---

## 1. The map

| Family | Examples | Key idea | Cost |
|---|---|---|---|
| **Linear** | MRT, ZF, RZF, SVD-based | $\mathbf x = \mathbf W\mathbf s$ | one matrix per subcarrier; near-optimal when M ≫ K |
| **Nonlinear** | dirty-paper coding (DPC), Tomlinson–Harashima (THP), vector perturbation (VP) | pre-cancel *known* interference at the transmitter instead of nulling it | successive encoding, modulo operations, lattice search |
| **Hybrid** | analog beams + small digital precoder | do part of the precoding with phase shifters after the RF chains | fewer RF chains; analog part is constrained |

## 2. Nonlinear: knowing the interference in advance

The transmitter knows every symbol it is about to send, so it knows exactly what interference user 1's symbol will cause at
user 2. **Dirty-paper coding** (Costa: "writing on dirty paper") shows that interference known at the transmitter costs *no*
capacity at all: user 2 can achieve the rate it would have without user 1. DPC achieves the capacity region of the multi-user
downlink, but needs impractical lattice codes.

**Tomlinson–Harashima precoding** is its practical cousin: users are ordered, each user's known interference from the
earlier ones is subtracted, and a **modulo** operation folds the result back into the constellation region so that the power
does not blow up. The receiver applies the same modulo. **Vector perturbation** instead adds a carefully chosen integer
offset to the whole symbol vector to minimise transmit power. These help most when M ≈ K, where ZF wastes power; with
M ≫ K, linear precoding is already within a small gap of capacity, which is one reason massive MIMO uses linear processing.

## 3. Hybrid: when RF chains are expensive

A fully digital array has one RF chain (DAC or ADC, mixer, amplifier) per antenna. At millimetre waves with hundreds of
antennas, the cost and power of those chains dominate. **Hybrid** precoding uses $N_{RF}$ chains, $K \le N_{RF} \ll M$: a
small digital precoder $\mathbf W_{BB}$ ($N_{RF}\times K$) and an analog network of phase shifters $\mathbf F_{RF}$
($M\times N_{RF}$, unit-modulus entries):

$$
\mathbf x = \mathbf F_{RF}\,\mathbf W_{BB}\,\mathbf s .
$$

<div class="nf-demo" data-demo="c-hybrid"></div>

Things to try (64 antennas, 4 users, 3 paths each):

- **At 20 dB**: fully digital 40.2 bit/s/Hz with 64 RF chains, hybrid 36.2 with only 4 (90 % of the rate with 6 % of the chains).
  Analog beams alone reach 25.7: without the digital stage the users interfere.
- **8 paths per user**: hybrid drops to 77 % of digital. Hybrid relies on the channel being **sparse in angle**, which holds at
  millimetre waves and much less below 6 GHz.
- **With 8 paths, add 4 extra RF chains**: the hybrid precoder points a second beam at each user's next-strongest path and is
  back at 90 % of digital, with 8 chains instead of 64.
- **Switch the diagram** between the three architectures to compare the hardware.

??? note "The maths: DPC, THP and the hybrid problem"
    **DPC** (Costa, 1983): for $y = x + s + n$ with interference $s$ known non-causally at the transmitter, the capacity is
    $\log_2(1 + P/N)$, as if $s$ were absent. With users encoded in order, user k sees only interference from users after it.

    **THP**: with the LQ decomposition $\mathbf H^H = \mathbf L\mathbf Q$ (lower-triangular $\mathbf L$), the transmitter computes
    $v_k = \mathrm{mod}_A\!\big(s_k - \sum_{j<k}\frac{l_{kj}}{l_{kk}}v_j\big)$ and sends $\mathbf x = \mathbf Q^H\mathbf v$; user k
    scales by $1/l_{kk}$ and applies the same modulo $\mathrm{mod}_A$.

    **Hybrid design** is often posed as $\min_{\mathbf F_{RF},\mathbf W_{BB}}\|\mathbf W_{\text{opt}} - \mathbf F_{RF}\mathbf W_{BB}\|_F$
    subject to $|[\mathbf F_{RF}]_{mn}| = 1/\sqrt M$; with sparse channels, choosing $\mathbf F_{RF}$ from array steering vectors of
    the dominant paths (as in the demo) is a near-optimal heuristic.

## Further reading

- M. H. M. Costa, "Writing on dirty paper," *IEEE Trans. Inf. Theory*, vol. 29, no. 3, 1983.
- H. Harashima and H. Miyakawa, "Matched-transmission technique for channels with intersymbol interference," *IEEE Trans. Commun.*, vol. 20, no. 4, 1972.
- B. M. Hochwald, C. B. Peel and A. L. Swindlehurst, "A vector-perturbation technique for near-capacity multiantenna multiuser communication—Part II: perturbation," *IEEE Trans. Commun.*, vol. 53, no. 3, 2005.
- O. El Ayach, S. Rajagopal, S. Abu-Surra, Z. Pi and R. W. Heath Jr., "Spatially sparse precoding in millimeter wave MIMO systems," *IEEE Trans. Wireless Commun.*, vol. 13, no. 3, 2014.

---

:octicons-arrow-left-24: [Uplink Combining: MR, ZF and MMSE](uplink-combining.md) &nbsp;·&nbsp; [Pilot Contamination](pilot-contamination.md) :octicons-arrow-right-24:
