"""
wavefront_phase.py -- figures for "Wavefront Propagation".

Compares the exact spherical-wave phase across a ULA with the planar
(far-field) and Fresnel (parabolic) approximations, and shows how the
planar-approximation phase error shrinks with distance.

Produces
  fig_wavefront_phase.png        phase across the aperture: exact / planar / Fresnel
  fig_phase_error_vs_distance.png  max phase error of the planar model vs r

Run:  python wavefront_phase.py [output_dir]
"""
import sys
import os
import numpy as np
import matplotlib.pyplot as plt

from nf_common import (wavelength, element_positions, aperture, rayleigh_distance,
                       element_distances, style, PALETTE)

out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
style()

f = 28e9
lam = wavelength(f)
k = 2 * np.pi / lam
N = 128
d = lam / 2
y = element_positions(N, d)
D = aperture(N, d)
RD = rayleigh_distance(D, lam)
print(f"N={N}, f={f/1e9:.0f} GHz, D={D:.3f} m, Rayleigh distance={RD:.1f} m")

# --------------------------------------------------------------------------
# 1) Path-length difference across the aperture, user at r = 5 m, theta = 30 deg
# --------------------------------------------------------------------------
r, th = 5.0, np.deg2rad(30)
exact = element_distances(r, th, y)[...] - r              # r_n - r
planar = -y * np.sin(th)                                   # 1st-order
fresnel = -y * np.sin(th) + y**2 * np.cos(th) ** 2 / (2 * r)  # 2nd-order

fig, axs = plt.subplots(1, 2, figsize=(11, 4.2))
ax = axs[0]
ax.plot(y * 100, exact / lam, lw=3, label="exact (spherical)")
ax.plot(y * 100, planar / lam, "--", lw=2, label="planar (far-field)")
ax.plot(y * 100, fresnel / lam, ":", lw=2.5, label="Fresnel (parabolic)")
ax.set_xlabel("element position $y_n$ [cm]")
ax.set_ylabel(r"$(r_n - r)/\lambda$ [wavelengths]")
ax.set_title(fr"Path difference, $r$ = {r:.0f} m, $\theta$ = 30°")
ax.legend()

ax = axs[1]
ax.plot(y * 100, 360 * (exact - planar) / lam, lw=2, color=PALETTE[1], label="exact − planar")
ax.plot(y * 100, 360 * (exact - fresnel) / lam, lw=2, color=PALETTE[2], label="exact − Fresnel")
ax.set_xlabel("element position $y_n$ [cm]")
ax.set_ylabel("phase error [deg]")
ax.set_title("Error of each approximation")
ax.legend()
fig.suptitle(f"ULA: N = {N}, d = λ/2, f = 28 GHz  (D = {D*100:.0f} cm, 2D²/λ = {RD:.0f} m)",
             fontsize=11, y=1.02)
fig.savefig(os.path.join(out, "fig_wavefront_phase.png"))
plt.close(fig)

# --------------------------------------------------------------------------
# 2) Max phase error of the planar model vs distance (broadside user)
# --------------------------------------------------------------------------
rs = np.logspace(np.log10(0.5), np.log10(2000), 400)
err_exact = np.array([np.max(np.abs(element_distances(ri, 0.0, y) - ri)) for ri in rs]) * k
err_approx = k * D**2 / (8 * rs)  # (D/2)^2 / (2r)

fig, ax = plt.subplots(figsize=(7.5, 4.4))
ax.loglog(rs, np.rad2deg(err_exact), lw=2.5, label="exact max phase error")
ax.loglog(rs, np.rad2deg(err_approx), "--", lw=2, label=r"approximation $\pi D^2/(4\lambda r)$")
ax.axhline(22.5, color="#455a64", ls=":", lw=1.5)
ax.text(0.6, 27, r"$\pi/8$ = 22.5°", color="#455a64")
ax.axvline(RD, color=PALETTE[1], ls="-.", lw=1.5)
ax.text(RD * 1.08, 3000, r"$2D^2/\lambda$" + f"\n= {RD:.0f} m", color=PALETTE[1])
ax.set_xlabel("distance $r$ [m]")
ax.set_ylabel("max phase error of planar model [deg]")
ax.set_title("The planar-wave model is accurate only beyond the Rayleigh distance")
ax.legend(loc="lower left")
fig.savefig(os.path.join(out, "fig_phase_error_vs_distance.png"))
plt.close(fig)
