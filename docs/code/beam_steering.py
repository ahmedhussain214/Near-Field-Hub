"""
beam_steering.py -- figures for "Beam Steering".

Produces
  fig_steering_patterns.png  far-field array factor: steering angle, aperture, grating lobes

Run:  python beam_steering.py [output_dir]
"""
import sys
import os
import numpy as np
import matplotlib.pyplot as plt

from nf_common import (wavelength, element_positions, aperture, rayleigh_distance,
                       nf_response, ff_response, style, PALETTE)

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
style()

th = np.linspace(-np.pi / 2, np.pi / 2, 4001)
deg = np.rad2deg(th)


def db(x):
    return 10 * np.log10(np.maximum(x, 1e-6))


# --------------------------------------------------------------------------
# 1) Far-field array factor |a(theta0)^H a(theta)|^2  (wavelength-normalised, lam = 1)
# --------------------------------------------------------------------------
lam = 1.0
fig, axs = plt.subplots(1, 2, figsize=(12, 4.2), layout="constrained")

ax = axs[0]
for N, t0, c in [(16, 0, PALETTE[0]), (16, 30, PALETTE[1]), (64, 30, PALETTE[2])]:
    y = element_positions(N, lam / 2)
    w = ff_response(np.deg2rad(t0), y, lam)
    g = np.abs(ff_response(th, y, lam) @ w.conj()) ** 2
    ax.plot(deg, db(g), lw=1.8, color=c, label=fr"N = {N}, $\theta_0$ = {t0}°")
ax.axhline(-3, color="#455a64", ls=":", lw=1)
ax.axhline(-13.26, color="#455a64", ls="--", lw=1)
ax.text(-88, -12.3, "first side lobe ≈ −13.3 dB", fontsize=9, color="#455a64")
ax.set_xlim(-90, 90)
ax.set_ylim(-40, 2)
ax.set_xlabel(r"angle $\theta$ [deg]")
ax.set_ylabel("normalised array gain [dB]")
ax.set_title(r"Steering with $\mathbf{w}=\mathbf{a}(\theta_0)$, $d=\lambda/2$")
ax.legend(loc="lower left", fontsize=9)

ax = axs[1]
N, t0 = 16, 30
for d, c, lab in [(0.5, PALETTE[0], r"$d=\lambda/2$"), (1.0, PALETTE[3], r"$d=\lambda$")]:
    y = element_positions(N, d)
    w = ff_response(np.deg2rad(t0), y, lam)
    g = np.abs(ff_response(th, y, lam) @ w.conj()) ** 2
    ax.plot(deg, db(g), lw=1.8, color=c, label=lab)
ax.annotate("grating lobe", xy=(-30, 0), xytext=(-75, -6), fontsize=10,
            arrowprops=dict(arrowstyle="->", color=PALETTE[3]), color=PALETTE[3])
ax.set_xlim(-90, 90)
ax.set_ylim(-40, 2)
ax.set_xlabel(r"angle $\theta$ [deg]")
ax.set_title(r"Element spacing and grating lobes (N = 16, $\theta_0$ = 30°)")
ax.legend(loc="lower right", fontsize=9)
fig.savefig(os.path.join(out, "fig_steering_patterns.png"))
plt.close(fig)

