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
from matplotlib.patches import Rectangle

from nf_common import wavelength, rayleigh_distance, reactive_limit, fresnel_distance, style, PALETTE

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
style()

# --------------------------------------------------------------------------
# 1) Schematic of the three field regions (not to scale)
#    Layout rule: every line stays inside |y| <= 1.75; all text lives in the
#    header strip (y > 2.1) or below the distance axis (y < -2.4), so no label
#    ever touches a line.
# --------------------------------------------------------------------------
from matplotlib.patches import FancyArrowPatch

fig, ax = plt.subplots(figsize=(10, 5.0))
ax.set_xlim(-1.3, 10.2)
ax.set_ylim(-3.35, 3.35)
ax.set_aspect("equal")
ax.axis("off")

XR, XB, XE = 0.38, 5.4, 10.0          # reactive edge, Rayleigh boundary, plot end
YB = 1.95                              # half-height of the coloured bands
C_REA, C_RNF, C_FF = "#fde0e3", "#e3e6f7", "#e0f2f0"
INK, MUTED = "#1f2a37", "#5b6472"

ax.add_patch(Rectangle((0.0, -YB), XR, 2 * YB, color=C_REA, ec="none", zorder=0))
ax.add_patch(Rectangle((XR, -YB), XB - XR, 2 * YB, color=C_RNF, ec="none", zorder=0))
ax.add_patch(Rectangle((XB, -YB), XE - XB, 2 * YB, color=C_FF, ec="none", zorder=0))

# antenna array: a column of small elements
ys = np.linspace(-1.35, 1.35, 10)
for yy in ys:
    ax.add_patch(Rectangle((-0.11, yy - 0.09), 0.22, 0.18, color=INK, zorder=3))
ax.plot([0, 0], [-1.45, 1.45], color=INK, lw=1.0, zorder=2)

# aperture dimension on the left of the array
ax.annotate("", xy=(-0.45, -1.44), xytext=(-0.45, 1.44),
            arrowprops=dict(arrowstyle="<->", color=MUTED, lw=1.1))
ax.text(-0.72, 0, "aperture $D$", rotation=90, ha="center", va="center", fontsize=11, color=INK)

# wavefronts: spherical arcs in the radiative near field, plane fronts in the far field
for rr in np.linspace(1.6, 4.8, 5):
    half = min(np.deg2rad(58), np.arcsin(min(1.0, 1.7 / rr)))
    t = np.linspace(-half, half, 120)
    ax.plot(rr * np.cos(t), rr * np.sin(t), color=PALETTE[0], lw=1.6, alpha=0.9, zorder=2)
for xx in np.linspace(6.1, 9.4, 5):
    ax.plot([xx, xx], [-1.7, 1.7], color=PALETTE[2], lw=1.6, alpha=0.9, zorder=2)

# boundaries (dashed), kept inside the bands
for xb in (XR, XB):
    ax.plot([xb, xb], [-YB, YB], ls=(0, (4, 3)), color="#455a64", lw=1.1, zorder=2)

# header strip above the bands: region names, centred over their own band
def header(x, title, sub, desc, color=INK):
    ax.text(x, 3.05, title, ha="center", va="center", fontsize=11.5, color=color, fontweight="bold")
    if sub:
        ax.text(x, 2.68, sub, ha="center", va="center", fontsize=10, color=color)
    ax.text(x, 2.28, desc, ha="center", va="center", fontsize=9.5, color=MUTED, style="italic")

header(XR / 2, "Reactive", "near field", "< λ/2", color="#b71c1c")
header((XR + XB) / 2 + 0.25, "Radiative near field", "(Fresnel region)", "spherical wavefronts: angle and distance")
header((XB + XE) / 2, "Far field", "(Fraunhofer region)", "planar wavefronts: angle only")

# distance axis with the two boundary ticks
ya = -2.35
ax.add_patch(FancyArrowPatch((0, ya), (XE + 0.1, ya), arrowstyle="-|>", mutation_scale=12,
                             color=INK, lw=1.2))
ax.text(XE + 0.1, ya - 0.3, "distance $r$", ha="right", va="top", fontsize=10.5, color=INK)
for xb, lab in [(XR, r"$\lambda/2$"), (XB, r"$2D^2/\lambda$")]:
    ax.plot([xb, xb], [ya - 0.09, ya + 0.09], color=INK, lw=1.2)
    ax.text(xb, ya - 0.22, lab, ha="center", va="top", fontsize=12, color=INK)

ax.text(XE, -3.3, "not to scale", ha="right", va="bottom", fontsize=8.5, color=MUTED, style="italic")
fig.savefig(os.path.join(out, "fig_regions.png"), dpi=200)
plt.close(fig)

# --------------------------------------------------------------------------
# 2) Rayleigh distance vs aperture size for several carrier frequencies
# --------------------------------------------------------------------------
D = np.linspace(0.05, 2.0, 400)  # aperture [m]
bands = [(3.5e9, "3.5 GHz"), (28e9, "28 GHz"), (100e9, "100 GHz"), (300e9, "300 GHz")]

fig, ax = plt.subplots(figsize=(8.2, 4.8))
ax.axhspan(1, 200, color="#9e9e9e", alpha=0.12, lw=0, zorder=0)
for i, (f, lab) in enumerate(bands):
    rd = rayleigh_distance(D, wavelength(f))
    ax.semilogy(D, rd, lw=2.4, color=PALETTE[i], zorder=3)
    # direct label at the right end of each curve (replaces the legend)
    ax.text(D[-1] + 0.04, rd[-1], lab, va="center", ha="left", fontsize=10.5,
            color=PALETTE[i], fontweight="bold")
# band label placed where no curve passes (bottom-right of the shaded band)
ax.text(1.97, 1.35, "typical cell / room distances (1–200 m)", ha="right", va="bottom",
        fontsize=9.5, color="#424242", zorder=4)
ax.set_xlim(0, 2.42)
ax.set_xticks(np.arange(0, 2.01, 0.25))
ax.spines["bottom"].set_bounds(0, 2.0)
ax.set_ylim(1e-2, 1e5)
ax.set_xlabel("Array aperture $D$ [m]")
ax.set_ylabel(r"Rayleigh distance $2D^2/\lambda$ [m]")
ax.grid(True, axis="y", which="major", alpha=0.3)
ax.grid(False, axis="x")
ax.set_title("Larger arrays and higher frequencies push users into the near field", fontsize=12)
fig.savefig(os.path.join(out, "fig_rayleigh_vs_aperture.png"), dpi=200)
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
