"""
array_response.py -- figure for "Array Response Vectors".

Produces
  fig_arv_phase.png   left: phase of the array response across the array (far field: linear,
                      near field: linear + quadratic); right: phase difference between
                      adjacent elements (far field: constant, near field: changes along the array)

Run:  python array_response.py [output_dir]
"""
import sys
import os
import numpy as np
import matplotlib.pyplot as plt

from nf_common import wavelength, element_positions, style

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
style()

f = 28e9
lam = wavelength(f)
k = 2 * np.pi / lam
N = 64
y = element_positions(N, lam / 2)
theta = np.deg2rad(20)
n = np.arange(N)

ff = k * y * np.sin(theta)                                   # far-field phase  k y_n sin(theta)
cases = [(1.0, "#d1495b"), (3.0, "#edae49")]                 # near-field distances [m]
C_FF = "#00798c"


def nf_phase(r):
    rn = np.sqrt(r**2 + y**2 - 2 * r * y * np.sin(theta))
    return -k * (rn - r)                                      # phase of exp(-jk(r_n - r))


fig, (a1, a2) = plt.subplots(1, 2, figsize=(10.5, 4.0))
a1.plot(n, np.rad2deg(ff), color=C_FF, lw=2.4, label="far field (planar)")
for r, c in cases:
    a1.plot(n, np.rad2deg(nf_phase(r)), color=c, lw=2.2, label=f"near field, r = {r:g} m")
a1.set_xlabel("element index n")
a1.set_ylabel("phase of $[\\mathbf{b}]_n$  [deg]")
a1.set_title("Phase across the array")
a1.legend(fontsize=9, loc="upper left", frameon=False)

a2.plot(n[:-1], np.rad2deg(np.diff(ff)), color=C_FF, lw=2.4, label="far field: constant")
for r, c in cases:
    a2.plot(n[:-1], np.rad2deg(np.diff(nf_phase(r))), color=c, lw=2.2, label=f"near field, r = {r:g} m")
a2.set_xlabel("element index n")
a2.set_ylabel("phase difference  $\\phi_{n+1}-\\phi_n$  [deg]")
a2.set_title("Phase difference between neighbours")
a2.legend(fontsize=9, loc="upper right", frameon=False)
for a in (a1, a2):
    a.grid(True, alpha=0.3)
fig.suptitle(f"ULA, N = {N}, d = λ/2, 28 GHz, source at θ = 20°", fontsize=10.5, y=1.0)
fig.tight_layout()
fig.savefig(os.path.join(out, "fig_arv_phase.png"), dpi=200)
plt.close(fig)
print("done")
