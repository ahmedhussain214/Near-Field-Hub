"""
beam_focusing.py -- figures for "Beam Focusing".

Produces
  fig_focus_range.png          gain along the range axis: focusing at several distances vs steering
  fig_distance_multiplexing.png  correlation between two users at the same angle
  fig_focus_sampling.png       correlation depends (approximately) only on cos^2(theta)/r

Run:  python beam_focusing.py [output_dir]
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

lam = wavelength(28e9)
N = 256
y = element_positions(N, lam / 2)
D = aperture(N, lam / 2)
RD = rayleigh_distance(D, lam)
print(f"N={N}, D={D:.2f} m, 2D^2/lambda={RD:.0f} m")


def db(x):
    return 10 * np.log10(np.maximum(x, 1e-6))


def gain_along_range(w, rs, theta=0.0):
    return np.abs(nf_response(rs, np.full_like(rs, theta), y, lam) @ w.conj()) ** 2


# --------------------------------------------------------------------------
# 1) Gain along range at broadside
# --------------------------------------------------------------------------
rs = np.logspace(np.log10(1), np.log10(2000), 3000)
fig, ax = plt.subplots(figsize=(7.8, 4.4))
for F, c in [(3, PALETTE[1]), (8, PALETTE[3]), (25, PALETTE[2])]:
    ax.semilogx(rs, db(gain_along_range(nf_response(F, 0.0, y, lam), rs)), lw=2, color=c,
                label=f"focused at F = {F} m")
    ax.axvline(F, color=c, ls=":", lw=1)
ax.semilogx(rs, db(gain_along_range(ff_response(0.0, y, lam), rs)), lw=2, color=PALETTE[0],
            ls="--", label="steered (far-field weights)")
ax.axhline(-3, color="#455a64", ls=":", lw=1)
ax.axvline(RD, color="#455a64", ls="-.", lw=1.2)
ax.text(RD * 1.06, -22, r"$2D^2/\lambda$", color="#455a64")
ax.set_ylim(-25, 1)
ax.set_xlabel("distance r along the beam axis [m]")
ax.set_ylabel("normalised array gain [dB]")
ax.set_title(f"Gain along range at broadside (N = {N}, 28 GHz, D = {D:.2f} m)")
ax.legend(loc="lower left", fontsize=9)
fig.savefig(os.path.join(out, "fig_focus_range.png"))
plt.close(fig)

# --------------------------------------------------------------------------
# 2) Distance-domain multiplexing: correlation between two users at the same angle
# --------------------------------------------------------------------------
r1 = 4.0
rs = np.logspace(np.log10(1), np.log10(500), 3000)
fig, ax = plt.subplots(figsize=(7.8, 4.4))
for Nn, c in [(64, PALETTE[1]), (128, PALETTE[3]), (256, PALETTE[2])]:
    yy = element_positions(Nn, lam / 2)
    b1 = nf_response(r1, 0.0, yy, lam)
    corr = np.abs(nf_response(rs, np.zeros_like(rs), yy, lam) @ b1.conj()) ** 2
    ax.semilogx(rs, db(corr), lw=2, color=c, label=f"N = {Nn}")
ax.axhline(0, color=PALETTE[0], ls="--", lw=1.6, label="far-field model (always 0 dB)")
ax.axvline(r1, color="#455a64", ls=":", lw=1)
ax.text(r1 * 1.05, -27, "user 1 at 4 m", color="#455a64", fontsize=9)
ax.set_ylim(-30, 2)
ax.set_xlabel("distance of user 2 (same angle, broadside) [m]")
ax.set_ylabel(r"$|\mathbf{b}(r_1,0)^H\mathbf{b}(r_2,0)|^2$ [dB]")
ax.set_title("Two users in the same direction can be separated by distance")
ax.legend(loc="lower right", fontsize=9)
fig.savefig(os.path.join(out, "fig_distance_multiplexing.png"))
plt.close(fig)

# --------------------------------------------------------------------------
# 3) Correlation vs the "Fresnel distance coordinate" u = cos^2(theta)/r
# --------------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(7.8, 4.2))
for tdeg, r0, c in [(0, 5.0, PALETTE[0]), (40, 5.0 * np.cos(np.deg2rad(40)) ** 2, PALETTE[1]),
                    (60, 5.0 * np.cos(np.deg2rad(60)) ** 2, PALETTE[2])]:
    t = np.deg2rad(tdeg)
    b0 = nf_response(r0, t, y, lam)
    u0 = np.cos(t) ** 2 / r0
    us = np.linspace(u0 - 0.15, u0 + 0.15, 1500)
    us = us[us > 1e-4]
    rr = np.cos(t) ** 2 / us
    corr = np.abs(nf_response(rr, np.full_like(rr, t), y, lam) @ b0.conj()) ** 2
    ax.plot(us - u0, corr, lw=2, color=c,
            label=fr"$\theta$ = {tdeg}°, $r_0$ = {r0:.2f} m")
ax.set_xlabel(r"$\cos^2\theta/r \;-\; \cos^2\theta/r_0$  [1/m]")
ax.set_ylabel(r"$|\mathbf{b}(r_0,\theta)^H\mathbf{b}(r,\theta)|^2$")
ax.set_title("Same curve for every angle: sample distance uniformly in cos²θ / r")
ax.legend(fontsize=9)
fig.savefig(os.path.join(out, "fig_focus_sampling.png"))
plt.close(fig)
print("done")
