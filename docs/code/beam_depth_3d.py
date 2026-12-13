"""
beam_depth_3d.py -- illustration for "Beam Depth".

Produces
  fig_beam_depth_3d.png   3D view of a near-field focused beam: the beam cone set by the
                          beamwidths in azimuth and elevation, the focal spot along range,
                          and the 3-dB beam depth between r_min and r_max.

The glow is computed, not painted: the gain along range is the exact Fresnel-integral profile
of a focused beam (F = 4.5, F_max = 12, arbitrary units), and across the beam it falls off
inside the cone. The volume is projected with an oblique (cabinet) projection.

Run:  python beam_depth_3d.py [output_dir]
"""
import sys
import os
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Polygon, FancyArrowPatch, Arc
from scipy.special import fresnel

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)

plt.rcParams.update({"font.family": "sans-serif", "font.sans-serif": ["Inter", "DejaVu Sans"],
                     "mathtext.fontset": "dejavusans", "font.size": 12})

# ------------------------------------------------------------------ geometry (arbitrary units)
F, FMAX = 4.5, 12.0
RMIN, RMAX = F / (1 + F / FMAX), F / (1 - F / FMAX)          # 3-dB edges (3.27, 7.20)
XEND = 10.2                                                  # length of the drawn cone
TA, TE = np.tan(np.deg2rad(13)), np.tan(np.deg2rad(9.5))       # half-width slopes (az, el)
A, B = 0.40, 0.26                                            # oblique projection of the y axis


def P(x, y, z):
    """Project 3D point (x = range, y = azimuth, z = elevation) to the page."""
    return np.array([x + A * y, z + B * y])


def corners(x):
    ya, ze = x * TA, x * TE
    return [P(x, -ya, -ze), P(x, ya, -ze), P(x, ya, ze), P(x, -ya, ze)]


# ------------------------------------------------------------------ focal glow
def gain_range(r):
    """|integral_{-1/2}^{1/2} exp(j beta x^2) dx|^2 with beta = 10.92 * F_max |1/r - 1/F|."""
    beta = 10.92 * FMAX * np.abs(1 / r - 1 / F)
    t = np.sqrt(2 * beta / np.pi) / 2
    S, C = fresnel(np.maximum(t, 1e-9))
    g = (C**2 + S**2) / np.maximum(t, 1e-9) ** 2
    return np.where(t < 1e-6, 1.0, g)


X0, X1, Z0, Z1 = -0.8, 11.6, -2.6, 3.0
nx, nz = 1240, 560
Xg, Zg = np.meshgrid(np.linspace(X0, X1, nx), np.linspace(Z0, Z1, nz))
img = np.zeros_like(Xg)
ys = np.linspace(-XEND * TA, XEND * TA, 90)
for y in ys:                                    # integrate along the projection direction
    x = Xg - A * y
    z = Zg - B * y
    ok = x > 0.05
    xs = np.where(ok, x, 1.0)
    u, v = y / (xs * TA), z / (xs * TE)       # normalised position inside the cone
    cross = np.exp(-2.6 * (u**2 + v**2))
    fade = np.clip((XEND + 0.6 - xs) / 1.2, 0, 1)             # soft end of the drawn cone
    img += np.where(ok & (np.abs(u) < 1) & (np.abs(v) < 1), gain_range(xs) * cross * fade / xs, 0.0)
img /= img.max()

# ------------------------------------------------------------------ figure
fig, ax = plt.subplots(figsize=(11, 5.4))
ax.set_xlim(X0, X1); ax.set_ylim(Z0, Z1); ax.set_aspect("equal"); ax.axis("off")

glow = LinearSegmentedColormap.from_list("glow", [(1, 1, 1, 0), (0.98, 0.55, 0.45, 0.55),
                                                  (0.88, 0.16, 0.20, 0.9), (0.62, 0.02, 0.12, 1)])
ax.imshow(img, extent=(X0, X1, Z0, Z1), origin="lower", cmap=glow, vmin=0, vmax=1,
          interpolation="bilinear", zorder=1)

EDGE = "#0f2c4c"
o = P(0, 0, 0)
c_end = corners(XEND)
# cone edges: the back-bottom edge is hidden, drawn dashed
for i, c in enumerate(c_end):
    ls = (0, (4, 3)) if i == 1 else "-"
    ax.plot([o[0], c[0]], [o[1], c[1]], color=EDGE, lw=1.0 if i == 1 else 1.4, ls=ls, zorder=3, alpha=0.9)
# beam axis
a_end = P(XEND, 0, 0)
ax.plot([o[0], a_end[0]], [o[1], a_end[1]], color=EDGE, lw=1, ls=(0, (2, 3)), zorder=3, alpha=0.6)

# cross-sections at r_min, r_F, r_max
for x, lw in [(RMIN, 1.3), (F, 1.6), (RMAX, 1.3)]:
    c = corners(x)
    ax.add_patch(Polygon(c, closed=True, fill=True, fc=(1, 1, 1, 0.10), ec=EDGE, lw=lw, zorder=4))
pf = P(F, 0, 0)
ax.plot(*pf, "o", color="white", mec=EDGE, mew=1.6, ms=7, zorder=6)

# array (gold panel at x = 0)
ARR = [P(0, -1.05, -1.55), P(0, 1.05, -1.55), P(0, 1.05, 1.55), P(0, -1.05, 1.55)]
ax.add_patch(Polygon(ARR, closed=True, fc="#f2b632", ec="#b7860b", lw=1.2, zorder=5))
ax.text(*(P(0, 0, -1.55) + [0.05, -0.32]), "array", ha="center", va="top", fontsize=11, color="#7a5a06")

# ------------------------------------------------------------------ annotations
NAV = "#0f2c4c"
# beam depth dimension line above the cone
yb = 2.55
xs_ = [corners(x)[2][0] for x in (RMIN, F, RMAX)]
for x, lab, xt in zip((RMIN, F, RMAX), (r"$r_{\min}$", r"$r_F$", r"$r_{\max}$"), xs_):
    top = corners(x)[2]
    ax.plot([xt, xt], [top[1] + 0.08, yb], color=NAV, lw=0.8, ls=(0, (2, 2)), zorder=4)
    ax.text(xt + 0.08, (top[1] + yb) / 2 + 0.1, lab, ha="left", va="center", fontsize=13, color=NAV,
            bbox=dict(fc="white", ec="none", alpha=0.9, pad=1), zorder=7)
ax.add_patch(FancyArrowPatch((xs_[0], yb), (xs_[2], yb), arrowstyle="<->", mutation_scale=14,
                             color="#c2185b", lw=1.6, zorder=6, shrinkA=0, shrinkB=0))
ax.plot([xs_[1]], [yb], "o", color="#c2185b", ms=4, zorder=7)
ax.text((xs_[0] + xs_[2]) / 2, yb + 0.12, "beam depth  $r_{\\mathrm{BD}} = r_{\\max} - r_{\\min}$",
        ha="center", va="bottom", fontsize=12, color="#c2185b", zorder=7)

# cross-section size at r_max: elevation and azimuth extents
c = corners(RMAX)
off = np.array([0.28, 0])
ax.add_patch(FancyArrowPatch(c[1] + off, c[2] + off, arrowstyle="<->", mutation_scale=12, color=NAV, lw=1.2, zorder=6))
ax.text(*((c[1] + c[2]) / 2 + off + [0.12, 0]), r"$\Delta r_{\mathrm{el}} \approx r\,\theta_{\mathrm{BW}}$",
        ha="left", va="center", fontsize=12, color=NAV)
m1, m2 = (c[0] + c[1]) / 2, (c[3] + c[2]) / 2       # mid-bottom front/back -> use bottom edge
offb = np.array([0, -0.25])
ax.add_patch(FancyArrowPatch(c[0] + offb, c[1] + offb, arrowstyle="<->", mutation_scale=12, color=NAV, lw=1.2, zorder=6))
ax.text(*((c[0] + c[1]) / 2 + offb + [0.15, -0.1]), r"$\Delta r_{\mathrm{az}} \approx r\,\varphi_{\mathrm{BW}}$",
        ha="left", va="top", fontsize=12, color=NAV)

# beamwidth angles at the apex
def ang(p):
    return np.degrees(np.arctan2(p[1] - o[1], p[0] - o[0]))


def arc_label(p1, p2, R, text, col, dr):
    a1, a2 = sorted((ang(p1), ang(p2)))
    ax.add_patch(Arc(o, 2 * R, 2 * R, theta1=a1, theta2=a2, color=col, lw=1.5, zorder=6))
    am = np.radians((a1 + a2) / 2)
    ax.text(o[0] + (R + dr) * np.cos(am), o[1] + (R + dr) * np.sin(am), text, fontsize=13,
            color=col, ha="left", va="center", zorder=7,
            bbox=dict(fc="white", ec="none", alpha=0.8, pad=0.5))


ce = corners(XEND)
arc_label(ce[0], ce[3], 1.7, r"$\theta_{\mathrm{BW}}$", "#2e7d32", 0.12)   # elevation (front face)
arc_label(ce[0], ce[1], 2.35, r"$\varphi_{\mathrm{BW}}$", "#6a1b9a", 0.15)  # azimuth (bottom face)

# note on asymmetry
ax.text(4.6, -2.5, "The spot reaches further behind the focus than in front:  "
        r"$r_F - r_{\min} < r_{\max} - r_F$", fontsize=10.5, color="#444", ha="center")

fig.savefig(os.path.join(out, "fig_beam_depth_3d.png"), dpi=220, bbox_inches="tight", pad_inches=0.08)
plt.close(fig)
print("done", round(RMIN, 2), round(RMAX, 2))
