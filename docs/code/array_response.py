"""
array_response.py -- figures for "Array Response Vectors".

Produces
  fig_arv_correlation.png   |a(theta)^H b(r, theta)|^2 vs distance: how much gain a
                            far-field beam loses on a near-field user
  fig_beam_patterns.png     beam steering (far-field weights) vs beam focusing
                            (near-field weights) over the x-y plane

Run:  python array_response.py [output_dir]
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

f = 28e9
lam = wavelength(f)
N = 128
d = lam / 2
y = element_positions(N, d)
D = aperture(N, d)
RD = rayleigh_distance(D, lam)

# --------------------------------------------------------------------------
# 1) Normalised gain of a far-field beam pointed at the user's angle
# --------------------------------------------------------------------------
rs = np.logspace(np.log10(0.5), np.log10(3 * RD), 500)
fig, ax = plt.subplots(figsize=(7.5, 4.4))
for deg in (0, 30, 60):
    th = np.deg2rad(deg)
    a = ff_response(th, y, lam)             # (N,)
    b = nf_response(rs, np.full_like(rs, th), y, lam)  # (R, N)
    g = np.abs(b @ a.conj()) ** 2           # |a^H b|^2, both unit norm
    ax.semilogx(rs, 10 * np.log10(g), lw=2.2, label=fr"$\theta$ = {deg}°")
ax.axvline(RD, color="#455a64", ls="-.", lw=1.4)
ax.text(RD * 1.07, -3, r"$2D^2/\lambda$", color="#455a64")
ax.set_ylim(-25, 1)
ax.set_xlabel("user distance $r$ [m]")
ax.set_ylabel(r"$|\mathbf{a}(\theta)^H\mathbf{b}(r,\theta)|^2$ [dB]")
ax.set_title(f"Far-field beam on a near-field user (N = {N}, 28 GHz)")
ax.legend(loc="upper left")
fig.savefig(os.path.join(out, "fig_arv_correlation.png"))
plt.close(fig)

# --------------------------------------------------------------------------
# 2) Beam steering vs beam focusing over the x-y plane
# --------------------------------------------------------------------------
r0, th0 = 4.0, np.deg2rad(20)
w_steer = ff_response(th0, y, lam)
w_focus = nf_response(r0, th0, y, lam)

xs = np.linspace(0.3, 16, 420)
ys = np.linspace(-3, 6, 260)
X, Y = np.meshgrid(xs, ys)
R = np.hypot(X, Y)
TH = np.arctan2(Y, X)


def gain_map(w):
    G = np.empty(R.size)
    Rf, Tf = R.ravel(), TH.ravel()
    for i in range(0, R.size, 8000):  # chunk to keep memory small
        b = nf_response(Rf[i:i + 8000], Tf[i:i + 8000], y, lam)
        G[i:i + 8000] = np.abs(b @ w.conj()) ** 2
    return G.reshape(R.shape)


fig, axs = plt.subplots(1, 2, figsize=(12, 3.9), sharey=True, layout="constrained")
for ax, w, title in [(axs[0], w_steer, "Beam steering (far-field weights)"),
                     (axs[1], w_focus, "Beam focusing (near-field weights)")]:
    G = gain_map(w)
    im = ax.pcolormesh(X, Y, 10 * np.log10(G + 1e-12), shading="auto",
                       cmap="magma", vmin=-25, vmax=0)
    ax.plot(r0 * np.cos(th0), r0 * np.sin(th0), "c+", ms=14, mew=2)
    ax.plot([0, 0], [y[0], y[-1]], color="w", lw=4)
    ax.set_title(title)
    ax.set_xlabel("x [m]")
    ax.set_aspect("equal")
    ax.grid(False)
axs[0].set_ylabel("y [m]")
cb = fig.colorbar(im, ax=axs, shrink=0.9)
cb.set_label("normalised array gain [dB]")
fig.suptitle(f"Target at r = {r0:.0f} m, θ = 20° (cyan +).  N = {N}, 28 GHz, "
             f"2D²/λ ≈ {RD:.0f} m", fontsize=11)
fig.savefig(os.path.join(out, "fig_beam_patterns.png"))
plt.close(fig)
print("done")
