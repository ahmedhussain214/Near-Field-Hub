---
title: "CFAR Detection"
description: "Deciding whether a target is present when the background level is unknown: cell-averaging, greatest-of, smallest-of and ordered-statistic CFAR, guard cells, masking and clutter edges. Interactive demo."
---

# CFAR Detection

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Why a **fixed threshold** fails
    - **Cell-averaging CFAR**: estimate the background from neighbouring cells
    - **GO, SO and OS** variants for clutter edges and multiple targets

    **Assumes:** [Clutter and MTI Filtering](clutter-and-mti.md).

---

## 1. The decision

After processing, every range (or range–Doppler) cell holds a power value, and the radar must decide: target or not? With a
fixed threshold the number of false alarms would swing wildly with the background level: rain, a clutter patch or a
jammer would flood the display. A **constant false-alarm rate (CFAR)** detector sets the threshold for each cell from its
neighbours instead:

$$
T = \alpha\,\hat\sigma^2,\qquad \hat\sigma^2 = \frac{1}{N}\sum_{\text{training cells}} x_i ,
$$

with a few **guard cells** on each side of the cell under test, so that the target's own energy does not raise its
threshold. For exponentially distributed noise (square-law detector), cell averaging gives exactly

$$
P_{FA} = \left(1 + \frac{\alpha}{N}\right)^{-N}\quad\Longrightarrow\quad \alpha = N\left(P_{FA}^{-1/N} - 1\right).
$$

<div class="nf-demo" data-demo="cfar"></div>

Things to try:

- **Close targets with CA-CFAR.** The second target sits in the first one's training window and raises its threshold: one of them is **masked**.
- **Smallest-of (SO).** It takes the quieter side of the window, so close targets survive, but at a clutter edge it lets clutter through.
- **Greatest-of (GO).** It takes the louder side: clean at clutter edges, worse for close targets.
- **Ordered statistic (OS).** It ranks the training cells and takes one near the top (here the 75th percentile): a few strong targets in the window hardly move it. Robust, at a small loss in a uniform background.
- **Guard cells.** The targets here occupy one cell, so removing the guard cells changes little. Real targets spread over a few cells (range sidelobes, straddling), and without guard cells they raise their own threshold.

## 2. CFAR in two dimensions

On a range–Doppler map, training cells surround the test cell in both dimensions. The range and Doppler sidelobes of a strong
target form a cross; placing the guard cells along that cross, rather than in a square, keeps the sidelobes out of the
noise estimate and avoids false alarms around strong targets.

??? note "The maths: the OS-CFAR threshold"
    With $N$ training cells sorted as $x_{(1)} \le \dots \le x_{(N)}$ and threshold $T = \alpha\, x_{(k)}$,

    $$
    P_{FA} = \prod_{i=0}^{k-1} \frac{N - i}{N - i + \alpha},
    $$

    which the demo solves numerically for $\alpha$. A typical choice is $k \approx 3N/4$.

## Further reading

- H. M. Finn and R. S. Johnson, "Adaptive detection mode with threshold control as a function of spatially sampled clutter-level estimates," *RCA Review*, vol. 29, 1968.
- H. Rohling, "Radar CFAR thresholding in clutter and multiple target situations," *IEEE Trans. Aerosp. Electron. Syst.*, vol. 19, no. 4, 1983.
- M. A. Richards, *Fundamentals of Radar Signal Processing*, 2nd ed., McGraw-Hill, 2014, ch. 7.

---

:octicons-arrow-left-24: [Clutter and MTI Filtering](clutter-and-mti.md) &nbsp;·&nbsp; [Angle Estimation with Arrays](angle-estimation.md) :octicons-arrow-right-24:
