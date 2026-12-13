"""
beam_depth.py -- figures for "Beam Depth".

Closed form (ULA, Fresnel approximation, derived in the post):
    F_max = (pi / (2*beta3)) * 2 D^2 cos^2(theta) / lambda  ~= 0.144 * 2 D^2 cos^2(theta) / lambda
    r_near = F / (1 + F/F_max),  r_far = F / (1 - F/F_max)   (r_far = inf if F >= F_max)
    BD_3dB = r_far - r_near = 2 F^2 F_max / (F_max^2 - F^2)
with beta3 ~= 10.92 the solution of |int_{-1/2}^{1/2} exp(-j beta x^2) dx|^2 = 1/2.

Produces
  fig_beam_depth_vs_focus.png  3-dB beam depth vs focal distance: closed form vs exact simulation

Run:  python beam_depth.py [output_dir]
"""
import sys
import os
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq

from nf_common import (wavelength, element_positions, aperture, rayleigh_distance,
                       nf_response, style, PALETTE)

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
style()


def chirp_gain(beta):
    x = np.linspace(-0.5, 0.5, 20001)
    return np.abs(np.trapezoid(np.exp(-1j * beta * x**2), x)) ** 2


BETA3 = brentq(lambda b: chirp_gain(b) - 0.5, 0.1, 50.0)
C_FMAX = np.pi / (2 * BETA3)
print(f"beta3 = {BETA3:.3f},  F_max = {C_FMAX:.4f} * 2D^2cos^2(theta)/lambda")

lam = wavelength(28e9)
N = 256
y = element_positions(N, lam / 2)
D = aperture(N, lam / 2)
RD = rayleigh_distance(D, lam)


def fmax(theta):
    return C_FMAX * RD * np.cos(theta) ** 2


def analytic_interval(F, theta=0.0):
    fm = fmax(theta)
    return F / (1 + F / fm), (F / (1 - F / fm) if F < fm else np.inf)


def simulated_interval(F, theta=0.0):
    rs = np.logspace(np.log10(F / 5), np.log10(80 * RD), 60000)
    w = nf_response(F, theta, y, lam)
    g = np.abs(nf_response(rs, np.full_like(rs, theta), y, lam) @ w.conj()) ** 2
    g /= g.max()
    i0 = np.argmax(g)
    lo = i0
    while lo > 0 and g[lo] >= 0.5:
        lo -= 1
    hi = i0
    while hi < len(g) - 1 and g[hi] >= 0.5:
        hi += 1
    return rs[lo], (rs[hi] if hi < len(g) - 1 else np.inf)


# --------------------------------------------------------------------------
# 2) Beam depth vs focal distance: closed form vs simulation, two angles
# --------------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(8, 4.4))
for tdeg, c in [(0, PALETTE[0]), (45, PALETTE[1])]:
    t = np.deg2rad(tdeg)
    fm = fmax(t)
    Fs = np.linspace(0.02, 0.98, 300) * fm
    bd = 2 * Fs**2 * fm / (fm**2 - Fs**2)
    ax.loglog(Fs, bd, lw=2.2, color=c, label=fr"closed form, $\theta$ = {tdeg}°")
    Fsim = np.array([0.05, 0.1, 0.2, 0.35, 0.5, 0.7, 0.85]) * fm
    sim = np.array([np.subtract(*simulated_interval(F, t)[::-1]) for F in Fsim])
    ax.loglog(Fsim, sim, "o", color=c, ms=6, mfc="white", mew=1.8,
              label=fr"exact simulation, $\theta$ = {tdeg}°")
    ax.axvline(fm, color=c, ls=":", lw=1)
ax.set_xlabel("focal distance F [m]")
ax.set_ylabel("3-dB beam depth [m]")
ax.set_title("Beam depth grows quickly and becomes infinite at F_max (dotted)")
ax.legend(fontsize=9, loc="upper left")
fig.savefig(os.path.join(out, "fig_beam_depth_vs_focus.png"))
plt.close(fig)

for F in (5, 15, 40):
    print(F, "analytic", [round(v, 2) for v in analytic_interval(F)],
          "sim", [round(v, 2) for v in simulated_interval(F)])
