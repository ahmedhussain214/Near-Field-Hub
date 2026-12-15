---
title: "Rayleigh and Rician Fading"
description: "Why the received signal fades by 20 dB or more when you move half a wavelength: the received gain as a sum of phasors, and the Rayleigh and Rician distributions."
---

# Rayleigh and Rician Fading

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The received gain as a **sum of path phasors**, and why it fades
    - **Rayleigh** fading: no dominant path, complex Gaussian gain
    - **Rician** fading: a line-of-sight path plus scatter, measured by the K-factor
    - How often deep fades happen, and why they ruin the bit error rate

    **Assumes:** [Path Loss and the Link Budget](path-loss-link-budget.md).

---

## 1. A sum of phasors

[Path loss](path-loss-link-budget.md) predicts the average power. Around that average, the signal changes far faster: moving
a few centimetres can drop it by 20 or 30 dB. The cause is **multipath**. The receiver sees many copies of the signal, each
reflected or scattered by a different object, each with its own phase. The received complex gain is their sum:

$$
h = \sum_{i} a_i\, e^{j\phi_i}.
$$

When the phases line up, the copies add; when they cancel, the signal almost vanishes. The phases depend on path lengths
measured in wavelengths, so a move of a fraction of a wavelength reshuffles them. At 3.5 GHz the wavelength is 8.6 cm.

## 2. Rayleigh: many paths, none dominant

With many paths of similar strength and random phases, the central limit theorem makes $h$ a **complex Gaussian** variable.
Its magnitude $|h|$ is **Rayleigh** distributed and its power $|h|^2$ is exponential. The useful numbers:

| Power below the average by | Probability |
|---|---|
| 10 dB | 9.5 % |
| 20 dB | 1 % |
| 30 dB | 0.1 % |

Each extra 10 dB of fade is ten times rarer, but never impossible.

## 3. Rician: a strong path plus scatter

If one path is much stronger, usually the line-of-sight path, the sum is that fixed phasor plus a Gaussian cloud. The
magnitude is then **Rician**. The **K-factor** is the power in the fixed path divided by the power in the scatter: K = 0
is Rayleigh, and large K approaches a non-fading channel.

<div class="nf-demo" data-demo="c-fading"></div>

Things to try:

- **Watch the phasors** while the receiver moves. Deep fades happen when the blue phasors curl back to the origin. They come
  roughly every half wavelength.
- **Rayleigh, 16 paths**: the measured share of positions below −10 dB is about 9 %, matching the 9.5 % of theory.
- **Set K = 10 dB**: the amber line-of-sight phasor dominates, the nulls disappear, and fades below −10 dB become rare (0.1 %).
- **Reduce the paths to 3**: the sum is no longer Gaussian and the histogram departs from the Rayleigh curve. "Rich
  scattering" is an assumption, not a law.

## 4. Why fading matters

On a non-fading link, the bit error rate of BPSK falls exponentially with SNR. Under Rayleigh fading it falls only as
**1/(4·SNR)**: 10 dB more power buys only ten times fewer errors. Almost all errors come from the rare deep fades. The cure is
**diversity**: several independently fading copies rarely fade together ([Diversity](diversity.md)), and many antennas [harden](channel-hardening.md) the
channel (Part 4).

??? note "The maths: Rayleigh and Rician statistics"
    Normalise the average power to $\mathbb E|h|^2 = 1$. With a K-factor $K$,

    $$
    h = \sqrt{\tfrac{K}{K+1}}\,e^{j\phi_0} + \sqrt{\tfrac{1}{K+1}}\,g,\qquad g\sim\mathcal{CN}(0,1).
    $$

    **Rayleigh** ($K = 0$): $r = |h|$ has density $f(r) = 2r\,e^{-r^2}$, and the power $\gamma = |h|^2$ is exponential:

    $$
    P(|h|^2 < x) = 1 - e^{-x} \approx x \quad (x \ll 1).
    $$

    **Rician**:

    $$
    f(r) = 2(K+1)\,r\;e^{-K-(K+1)r^2}\;I_0\!\left(2r\sqrt{K(K+1)}\right),
    $$

    with $I_0$ the modified Bessel function of the first kind.

    **BPSK under Rayleigh fading** with average SNR $\bar\gamma$, averaging $Q(\sqrt{2\gamma})$ over the exponential density:

    $$
    P_b = \frac12\left(1 - \sqrt{\frac{\bar\gamma}{1+\bar\gamma}}\right) \approx \frac{1}{4\bar\gamma}.
    $$

    The **Nakagami-m** distribution is a common two-parameter alternative; $m = 1$ is Rayleigh and $m = (K+1)^2/(2K+1)$ matches a
    Rician channel of factor $K$.

## Further reading

- S. O. Rice, "Mathematical analysis of random noise," *Bell Syst. Tech. J.*, vol. 23–24, 1944–45.
- R. H. Clarke, "A statistical theory of mobile-radio reception," *Bell Syst. Tech. J.*, vol. 47, 1968.
- D. Tse and P. Viswanath, *Fundamentals of Wireless Communication*, Cambridge University Press, 2005, ch. 2–3.
- A. Goldsmith, *Wireless Communications*, Cambridge University Press, 2005, ch. 3 and 6.

---

:octicons-arrow-left-24: [Path Loss and the Link Budget](path-loss-link-budget.md) &nbsp;·&nbsp; [Delay Spread and Coherence Bandwidth](delay-spread-coherence-bandwidth.md) :octicons-arrow-right-24:
