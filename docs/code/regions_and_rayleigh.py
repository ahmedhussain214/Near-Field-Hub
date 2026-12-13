"""
regions_and_rayleigh.py -- figures for "Basics of the Radiative Near Field".

Produces
  fig_regions.png               schematic of reactive (lambda/2) / radiative NF / far field
  fig_rayleigh_vs_aperture.png  Rayleigh distance vs aperture for several bands

Run:  python regions_and_rayleigh.py [output_dir]
"""
import sys
import os
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import Wedge, Rectangle

from nf_common import wavelength, rayleigh_distance, reactive_limit, fresnel_distance, style, PALETTE

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
style()

# --------------------------------------------------------------------------
# 1) Schematic of the three field regions (not to scale)
# --------------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(9, 4.2))
ax.set_xlim(0, 10)
ax.set_ylim(-3.2, 3.2)
ax.set_aspect("equal")
ax.axis("off")

R1, R2, R3 = 0.55, 5.2, 9.6
cols = ["#ffcdd2", "#c5cae9", "#e0f2f1"]
for (r_in, r_out, c) in [(0, R2, cols[1]), (R2, R3, cols[2])]:
    ax.add_patch(Wedge((0, 0), r_out, -90, 90, width=r_out - r_in, color=c, ec="none"))
# reactive region: a thin layer hugging every element of the array (about lambda/2 thick)
from matplotlib.patches import FancyBboxPatch
ax.add_patch(FancyBboxPatch((-0.12, -1.0), 0.47, 2.0, boxstyle="round,pad=0.05,rounding_size=0.18",
                            color=cols[0], ec="none", zorder=1))

# antenna aperture
ax.add_patch(Rectangle((-0.12, -0.9), 0.24, 1.8, color="#263238", zorder=2))
ax.text(-0.15, 1.15, "aperture $D$", ha="left", fontsize=10)

# wavefronts: curved in near field, flat-ish in far field
for rr in np.linspace(1.6, 4.8, 5):
    t = np.linspace(-0.55, 0.55, 80)
    ax.plot(rr * np.cos(t), rr * np.sin(t), color=PALETTE[0], lw=1.2, alpha=0.8)
for xx in np.linspace(6.0, 9.0, 4):
    ax.plot([xx, xx], [-1.9, 1.9], color=PALETTE[2], lw=1.2, alpha=0.8)

ax.annotate("reactive near field:\nthin layer within ~λ/2\nof the elements", xy=(0.32, -0.6), xytext=(0.25, -2.95),
            fontsize=9, ha="left", arrowprops=dict(arrowstyle="->", color="#c62828"), color="#c62828")
ax.text((R1 + R2) / 2 + 1.5, -2.6, "radiative near field\nspherical wavefronts",
        ha="center", fontsize=10)
ax.text((R2 + R3) / 2, -2.6, "far field\n(Fraunhofer region)\nplanar wavefronts", ha="center", fontsize=10)

for r, lab in [(0.4, r"$\lambda/2$"), (R2, r"$2D^2/\lambda$")]:
    ax.annotate(lab, xy=(r, 0), xytext=(r, 2.55), ha="center", fontsize=11,
                arrowprops=dict(arrowstyle="-", ls="--", color="#455a64"))
ax.set_title("Field regions around an antenna array (not to scale)", fontsize=12)
fig.savefig(os.path.join(out, "fig_regions.png"))
plt.close(fig)

# --------------------------------------------------------------------------
# 2) Rayleigh distance vs aperture size for several carrier frequencies
# --------------------------------------------------------------------------
D = np.linspace(0.05, 2.0, 400)  # aperture [m]
bands = [(3.5e9, "3.5 GHz"), (28e9, "28 GHz"), (100e9, "100 GHz"), (300e9, "300 GHz")]

fig, ax = plt.subplots(figsize=(7.5, 4.6))
for f, lab in bands:
    ax.semilogy(D, rayleigh_distance(D, wavelength(f)), lw=2.2, label=lab)
ax.axhspan(1, 200, color="#9e9e9e", alpha=0.10)
ax.text(0.08, 120, "typical cell / room distances", fontsize=9, color="#424242")
ax.set_xlabel("Array aperture $D$ [m]")
ax.set_ylabel(r"Rayleigh distance $2D^2/\lambda$ [m]")
ax.set_ylim(1e-2, 1e5)
ax.set_title("Larger arrays + higher frequencies push users into the near field")
ax.legend(title="carrier", loc="lower right")
fig.savefig(os.path.join(out, "fig_rayleigh_vs_aperture.png"))
plt.close(fig)

# --------------------------------------------------------------------------
# Print the table used in the text
# --------------------------------------------------------------------------
print(f"{'f':>8} {'D':>6} {'lambda[mm]':>11} {'lambda/2[mm]':>13} {'Fresnel 0.62sqrt(D^3/l)':>24} {'2D^2/l':>10}")
for f, lab in bands:
    for d in (0.1, 0.5, 1.0):
        lam = wavelength(f)
        print(f"{lab:>8} {d:6.2f} {lam*1e3:11.2f} {reactive_limit(lam)*1e3:13.2f} {fresnel_distance(d, lam):24.2f} "
              f"{rayleigh_distance(d, lam):10.1f}")
