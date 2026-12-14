---
title: "Kalman Filtering for Tracking"
description: "Smoothing noisy position fixes with a motion model: the predict–correct cycle, tuning, and the error it removes. Interactive 2D tracking demo."
---

# Kalman Filtering for Tracking

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - The **predict–correct** cycle of the Kalman filter
    - The **constant-velocity** model for tracking
    - **Tuning**: process noise versus measurement noise, smoothing versus lag

---

## 1. Use what you know about motion

A positioning system gives a noisy fix every few hundred milliseconds. Treating each fix on its own throws away an important
fact: **targets do not jump**. A Kalman filter keeps a state (position and velocity) with its uncertainty and, at every step:

1. **Predicts** where the target should be now, from the previous state and a motion model (uncertainty grows).
2. **Corrects** the prediction with the new measurement, weighted by how much it trusts each (uncertainty shrinks).

The weight is the **Kalman gain**. It is large when measurements are precise or the target is agile, and small when the
measurements are noisy and the motion is smooth.

<div class="nf-demo" data-demo="kalman"></div>

Things to try:

- **Noisy fixes (2 m).** The filter's track stays smooth and its error is several times smaller than the raw error.
- **Tuning × 0.01.** The filter believes the target barely accelerates: very smooth, but it cuts corners and lags behind turns.
- **Tuning × 100.** It believes the target is wild: it follows every noisy fix.
- **Manoeuvring 5 m/s².** An agile target leaves less to gain from smoothing.

??? note "The maths: the Kalman filter"
    State $\mathbf x = (x, y, v_x, v_y)$, motion $\mathbf x_k = \mathbf F\mathbf x_{k-1} + \mathbf w_k$ with
    $\mathbf F = \begin{bmatrix}\mathbf I & \Delta t\,\mathbf I\\ \mathbf 0 & \mathbf I\end{bmatrix}$ and process noise $\mathbf Q$ (random acceleration);
    measurement $\mathbf z_k = \mathbf H\mathbf x_k + \mathbf v_k$, $\mathbf H = [\mathbf I\ \mathbf 0]$, noise $\mathbf R$.

    $$
    \begin{aligned}
    &\text{predict:} && \hat{\mathbf x}^- = \mathbf F\hat{\mathbf x}, && \mathbf P^- = \mathbf F\mathbf P\mathbf F^\mathsf T + \mathbf Q,\\
    &\text{gain:} && \mathbf K = \mathbf P^-\mathbf H^\mathsf T(\mathbf H\mathbf P^-\mathbf H^\mathsf T + \mathbf R)^{-1},\\
    &\text{correct:} && \hat{\mathbf x} = \hat{\mathbf x}^- + \mathbf K(\mathbf z - \mathbf H\hat{\mathbf x}^-), && \mathbf P = (\mathbf I - \mathbf K\mathbf H)\mathbf P^- .
    \end{aligned}
    $$

    For nonlinear measurements (ranges, angles) the extended (EKF) or unscented (UKF) Kalman filter linearises around the prediction;
    for strongly non-Gaussian cases, a [particle filter](particle-filter.md) is used.

## Further reading

- R. E. Kalman, "A new approach to linear filtering and prediction problems," *Journal of Basic Engineering*, vol. 82, 1960.
- P. D. Groves, *Principles of GNSS, Inertial, and Multisensor Integrated Navigation Systems*, 2nd ed., Artech House, 2013.
