"""
beam_focusing.py -- figures for "Beam Focusing".

Produces
  fig_focus_range.png          gain along the range axis: focusing at several distances vs steering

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

