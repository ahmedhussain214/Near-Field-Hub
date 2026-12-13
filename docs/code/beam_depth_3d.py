"""
beam_depth_3d.py -- illustration for "Beam Depth".

Produces
  fig_beam_depth_3d.png   perspective 3D view of a near-field focused beam: the planar array,
                          the beam cone set by the beamwidths in azimuth and elevation, the
                          focal spot along range and the 3-dB beam depth between r_min and r_max.

The glow is computed, not painted: the gain along range is the exact Fresnel-integral profile
of a focused beam (F = 4.5, F_max = 12, arbitrary units) and across the beam it falls off
inside the cone. It is rendered by ray-marching through the volume with a pinhole camera.

Run:  python beam_depth_3d.py [output_dir]
"""
import sys
import os
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Polygon, FancyArrowPatch
from scipy.special import fresnel

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
plt.rcParams.update({"font.family": "sans-serif", "font.sans-serif": ["Inter", "DejaVu Sans"],
                     "mathtext.fontset": "dejavusans", "font.size": 12})

# ------------------------------------------------------------------ scene (arbitrary units)
F, FMAX = 4.5, 12.0
RMIN, RMAX = F / (1 + F / FMAX), F / (1 - F / FMAX)          # 3-dB edges (3.27, 7.20)
XEND = 10.5
TA, TE = np.tan(np.deg2rad(12)), np.tan(np.deg2rad(9))       # half-width slopes (azimuth, elevation)
AW, AH = 1.15, 1.15                                          # array half-width / half-height

# pinhole camera: x = range, y = azimuth, z = elevation
T = np.array([4.6, 0.0, -0.3])
C = T + np.array([0.62, -1.0, 0.42]) * 16.0
fwd = (T - C) / np.linalg.norm(T - C)
right = np.cross(fwd, [0, 0, 1.0]); right /= np.linalg.norm(right)
up = np.cross(right, fwd)


def P(p):
    """Project 3D point(s) to the image plane (focal length 1)."""
    v = np.asarray(p, float) - C
    zc = v @ fwd
    return np.stack([v @ right / zc, v @ up / zc], axis=-1)


def corners(x):
    ya, ze = x * TA, x * TE
    # 0 front-bottom, 1 back-bottom, 2 back-top, 3 front-top   (front = -y, towards the camera)
    return np.array([[x, -ya, -ze], [x, ya, -ze], [x, ya, ze], [x, -ya, ze]])


# ------------------------------------------------------------------ focal glow (ray marching)
def gain_range(r):
    beta = 10.92 * FMAX * np.abs(1 / r - 1 / F)
    t = np.maximum(np.sqrt(2 * beta / np.pi) / 2, 1e-9)
    S, Cc = fresnel(t)
    return np.where(t < 1e-6, 1.0, (Cc**2 + S**2) / t**2)


pts2 = P(np.vstack([corners(XEND), [[0, -AW, -AH], [0, AW, AH], [0, -AW, AH], [0, AW, -AH]]]))
u0, v0 = pts2.min(0) - 0.03
u1, v1 = pts2.max(0) + 0.03
nu, nv = 900, int(900 * (v1 - v0) / (u1 - u0))
U, V = np.meshgrid(np.linspace(u0, u1, nu), np.linspace(v0, v1, nv))
img = np.zeros_like(U)
ts = np.linspace(8.0, 30.0, 260)
dt = ts[1] - ts[0]
for j in range(nv):
    d = fwd[None, :] + U[j][:, None] * right[None, :] + V[j][:, None] * up[None, :]
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    pts = C[None, None, :] + ts[None, :, None] * d[:, None, :]       # (nu, nt, 3)
    x, y, z = pts[..., 0], pts[..., 1], pts[..., 2]
    xs = np.maximum(x, 0.05)
    a, b = y / (xs * TA), z / (xs * TE)
    inside = (x > 0.05) & (x < XEND) & (np.abs(a) < 1) & (np.abs(b) < 1)
    fade = np.clip((XEND - xs) / 1.2, 0, 1)
    dens = np.where(inside, gain_range(xs) * np.exp(-2.6 * (a**2 + b**2)) * fade / xs, 0.0)
    img[j] = dens.sum(1) * dt
img /= img.max()

# ------------------------------------------------------------------ figure
fig, ax = plt.subplots(figsize=(11, 11 * (v1 - v0) / (u1 - u0) + 0.9))
ax.set_xlim(u0, u1); ax.set_ylim(v0 - 0.02, v1 + 0.10); ax.set_aspect("equal"); ax.axis("off")
NAV, EDGE = "#0f2c4c", "#1f3b5c"

# array panel (behind everything), with its element grid
arr = np.array([[0, -AW, -AH], [0, AW, -AH], [0, AW, AH], [0, -AW, AH]])
ax.add_patch(Polygon(P(arr), closed=True, fc="#f2b632", ec="#a77a08", lw=1.3, zorder=1))
g = np.linspace(-0.85, 0.85, 8)
ey, ez = np.meshgrid(g * AW, g * AH)
ep = P(np.stack([np.zeros(ey.size), ey.ravel(), ez.ravel()], 1))
ax.plot(ep[:, 0], ep[:, 1], "s", ms=3.2, color="#8a6304", zorder=2)
lab = P([0, 0, -AH - 0.45])
ax.text(*lab, "planar array", ha="center", va="top", fontsize=11, color="#7a5a06")

# cone faces: back faces first (light), then the glow, then front faces and edges
o = P([0, 0, 0])
ce = corners(XEND)
pe = P(ce)
faces = {"bottom": (0, 1), "back": (1, 2), "top": (2, 3), "front": (3, 0)}
for name in ("back", "bottom"):
    i, k = faces[name]
    ax.add_patch(Polygon([o, pe[i], pe[k]], closed=True, fc="#9fb3c8", alpha=0.07, ec="none", zorder=2))

glow = LinearSegmentedColormap.from_list("glow", [(1, 1, 1, 0), (0.98, 0.55, 0.45, 0.5),
                                                  (0.88, 0.16, 0.20, 0.9), (0.60, 0.02, 0.12, 1)])
ax.imshow(img, extent=(u0, u1, v0, v1), origin="lower", cmap=glow, vmin=0, vmax=1,
          interpolation="bilinear", zorder=3)

for name in ("top", "front"):
    i, k = faces[name]
    ax.add_patch(Polygon([o, pe[i], pe[k]], closed=True, fc="#c9d6e3", alpha=0.06, ec="none", zorder=4))
# cone edges; the back-bottom edge is hidden
for i in range(4):
    ax.plot([o[0], pe[i, 0]], [o[1], pe[i, 1]], color=EDGE, lw=1.0 if i == 1 else 1.5,
            ls=(0, (4, 3)) if i == 1 else "-", alpha=0.95, zorder=5)
ax.plot(*np.array([o, P([XEND + 0.4, 0, 0])]).T, color=EDGE, lw=0.9, ls=(0, (2, 3)), alpha=0.6, zorder=5)

# open end of the drawn cone (faint)
ax.add_patch(Polygon(pe, closed=True, fill=False, ec=EDGE, lw=0.8, ls=(0, (2, 3)), alpha=0.35, zorder=5))

# cross-sections (hidden edges dashed)
for x, lw in [(RMIN, 1.3), (F, 1.7), (RMAX, 1.3)]:
    c = P(corners(x))
    ax.add_patch(Polygon(c, closed=True, fc=(1, 1, 1, 0.16), ec="none", zorder=6))
    for i, k in [(0, 3), (3, 2), (0, 1)]:                           # visible edges
        ax.plot(*c[[i, k]].T, color=NAV, lw=lw, zorder=7)
    for i, k in [(1, 2)]:                                           # back edge, partly hidden
        ax.plot(*c[[i, k]].T, color=NAV, lw=lw * 0.8, ls=(0, (3, 2)), zorder=7)
pf = P([F, 0, 0])
ax.plot(*pf, "o", color="white", mec=NAV, mew=1.6, ms=7, zorder=9)

# ------------------------------------------------------------------ annotations
zt = XEND * TE * 0.98 + 0.55                                        # dimension line height (3D)
yt = 0.0
A3 = lambda x: P([x, yt, zt])
for x, txt in [(RMIN, r"$r_{\min}$"), (F, r"$r_F$"), (RMAX, r"$r_{\max}$")]:
    top = P([x, 0, x * TE])
    a = A3(x)
    ax.plot([top[0], a[0]], [top[1], a[1]], color=NAV, lw=0.8, ls=(0, (2, 2)), zorder=8)
    ax.text(a[0] + 0.004, (top[1] + a[1]) / 2, txt, fontsize=13, color=NAV, ha="left", va="center",
            bbox=dict(fc="white", ec="none", alpha=0.85, pad=0.8), zorder=9)
ax.add_patch(FancyArrowPatch(A3(RMIN), A3(RMAX), arrowstyle="<->", mutation_scale=14,
                             color="#c2185b", lw=1.7, zorder=9, shrinkA=0, shrinkB=0))
ax.plot(*A3(F), "o", color="#c2185b", ms=4, zorder=10)
mid = (A3(RMIN) + A3(RMAX)) / 2
ax.text(mid[0], mid[1] + 0.012, r"beam depth  $r_{\mathrm{BD}} = r_{\max} - r_{\min}$",
        ha="center", va="bottom", fontsize=12, color="#c2185b", zorder=10, rotation=np.degrees(
            np.arctan2(*(A3(RMAX) - A3(RMIN))[::-1])), rotation_mode="anchor")

# beam size at r_max
c3 = corners(RMAX)
off = np.array([0.0, 0.40, 0])
p1, p2 = P(c3[1] + off), P(c3[2] + off)
ax.add_patch(FancyArrowPatch(p1, p2, arrowstyle="<->", mutation_scale=12, color=NAV, lw=1.3, zorder=9, shrinkA=0, shrinkB=0))
ax.text(*((p1 + p2) / 2 + [0.012, -0.035]), r"$\Delta r_{\mathrm{el}} \approx r\,\theta_{\mathrm{BW}}$", fontsize=12.5,
        color=NAV, ha="left", va="center", bbox=dict(fc="white", ec="none", alpha=0.85, pad=0.8), zorder=10)
offb = np.array([0, 0, -0.32])
q1, q2 = P(c3[0] + offb), P(c3[1] + offb)
ax.add_patch(FancyArrowPatch(q1, q2, arrowstyle="<->", mutation_scale=12, color=NAV, lw=1.3, zorder=9, shrinkA=0, shrinkB=0))
ax.text(*((q1 + q2) / 2 + [0.004, -0.016]), r"$\Delta r_{\mathrm{az}} \approx r\,\varphi_{\mathrm{BW}}$", fontsize=12.5,
        color=NAV, ha="left", va="top", zorder=10)

# beamwidth arcs on the front face (elevation) and bottom face (azimuth)
t = np.linspace(-1, 1, 60)
R = 2.35
el = P(np.stack([np.full_like(t, R), np.full_like(t, -R * TA), R * TE * t], 1))
ax.plot(*el.T, color="#2e7d32", lw=1.8, zorder=8)
m = el[-1]
ax.text(m[0] + 0.008, m[1] + 0.006, r"$\theta_{\mathrm{BW}}$", fontsize=13.5, color="#2e7d32", ha="left", va="bottom", zorder=10,
        bbox=dict(fc="white", ec="none", alpha=0.85, pad=0.5))
R2 = 1.55
az = P(np.stack([np.full_like(t, R2), R2 * TA * t, np.full_like(t, -R2 * TE)], 1))
ax.plot(*az.T, color="#6a1b9a", lw=1.8, zorder=8)
ax.text(*(az[0] + [0.0, -0.014]), r"$\varphi_{\mathrm{BW}}$", fontsize=13.5, color="#6a1b9a", ha="center", va="top", zorder=10)

fig.savefig(os.path.join(out, "fig_beam_depth_3d.png"), dpi=200, bbox_inches="tight", pad_inches=0.06)
plt.close(fig)
print("done", round(RMIN, 2), round(RMAX, 2))
