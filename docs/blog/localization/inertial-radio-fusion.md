---
title: "Fusing Inertial Sensors with Radio Positioning"
description: "Why inertial navigation drifts, why radio fixes are noisy and sparse, and how a Kalman filter combines them and estimates sensor bias. Interactive demo."
---

# Fusing Inertial Sensors with Radio Positioning

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - **Inertial navigation**: smooth and fast, but drifting
    - **Radio fixes**: drift-free, but noisy and intermittent
    - **Fusion** with a Kalman filter that also estimates the sensor bias

    **Assumes:** [Kalman Filtering](kalman-filter.md).

---

## 1. Two imperfect sensors

An **inertial measurement unit** (accelerometers and gyroscopes) measures motion hundreds of times per second, needs no
infrastructure and works everywhere. Position comes from integrating acceleration **twice**, so a tiny constant bias $b$
grows into a position error of $\tfrac12 b t^2$: 0.05 m/s² of bias becomes 90 m after one minute.

**Radio positioning** has the opposite character: each fix is independent (no drift), but noisy, sometimes slow, and sometimes missing (blockage, NLOS).

Fusion uses the inertial sensor to predict between fixes and the radio fixes to stop the drift. Putting the bias in the
state vector lets the filter **learn** it from the disagreement between the two.

<div class="nf-demo" data-demo="ins-fusion"></div>

Things to try:

- **Inertial only.** The red track spirals away; its error grows faster and faster.
- **Sparse fixes (5 s).** The fused track still follows the truth between fixes, because the inertial sensor carries it.
- **Noisy fixes (3 m).** The fused track is much smoother than the fixes themselves.
- **Bias estimate.** After a few laps, the filter's bias estimate approaches the true value and the drift between fixes shrinks.

??? note "The maths: loosely coupled INS/radio fusion"
    State $\mathbf x = (x, y, v_x, v_y, b_x, b_y)$. The measured acceleration $\tilde{\mathbf a} = \mathbf a + \mathbf b + \mathbf n$
    drives the prediction as a control input; the bias states enter with a minus sign and follow a slow random walk. Radio
    fixes update the position states with $\mathbf H = [\mathbf I\ \mathbf 0\ \mathbf 0]$. This is a **loosely coupled** design:
    the radio system delivers positions. A **tightly coupled** design feeds raw ranges, angles or pseudoranges directly to an EKF,
    which keeps working when too few anchors are visible for a full fix, for example a single near-field array.

## 2. In practice

- Phones fuse GNSS, Wi-Fi/BLE, cellular and inertial sensors continuously; pedestrian dead reckoning (step detection + heading) replaces full integration.
- Vehicles add wheel odometry and cameras; robots add lidar (SLAM).
- Heading drift from gyroscopes is as important as accelerometer bias and is handled the same way.

## Further reading

- P. D. Groves, *Principles of GNSS, Inertial, and Multisensor Integrated Navigation Systems*, 2nd ed., Artech House, 2013.
