"""
nf_common.py -- shared helpers for the Near-Field Hub simulation scripts.

Geometry convention used throughout the tutorial
------------------------------------------------
* A uniform linear array (ULA) of N elements lies on the y-axis, centred at
  the origin, with spacing d (default lambda/2).
* Element n sits at y_n = delta_n * d, with delta_n = n - (N-1)/2.
* A user / target is at polar coordinates (r, theta): distance r from the
  array centre and angle theta measured from broadside (the x-axis).
"""
import numpy as np

C0 = 299_792_458.0  # speed of light [m/s]


def wavelength(f_hz):
    return C0 / f_hz


def element_positions(N, d):
    """y-coordinates of the N array elements (array centred at the origin)."""
    delta = np.arange(N) - (N - 1) / 2
    return delta * d


def aperture(N, d):
    """Physical aperture D of a ULA (first to last element)."""
    return (N - 1) * d


def rayleigh_distance(D, lam):
    """Fraunhofer / Rayleigh distance 2 D^2 / lambda."""
    return 2 * D**2 / lam


def reactive_limit(lam):
    """Inner boundary of the radiative near field for an array of small elements: lambda/2."""
    return lam / 2


def fresnel_distance(D, lam):
    """Classical Fresnel distance 0.62 sqrt(D^3/lambda): where the Fresnel (parabolic)
    approximation becomes accurate for a single aperture antenna. Not a reactive boundary for arrays."""
    return 0.62 * np.sqrt(D**3 / lam)


def element_distances(r, theta, y):
    """Exact distance from a point (r, theta) to each element at positions y."""
    r = np.asarray(r)[..., None]
    theta = np.asarray(theta)[..., None]
    return np.sqrt(r**2 + y**2 - 2 * r * y * np.sin(theta))


def nf_response(r, theta, y, lam):
    """Exact (spherical-wave) near-field array response vector, unit norm.

    b_n(r, theta) = exp(-j k (r_n - r)) / sqrt(N)
    """
    k = 2 * np.pi / lam
    rn = element_distances(r, theta, y)
    return np.exp(-1j * k * (rn - np.asarray(r)[..., None])) / np.sqrt(len(y))


def fresnel_response(r, theta, y, lam):
    """Second-order (Fresnel / parabolic-wavefront) approximation."""
    k = 2 * np.pi / lam
    r = np.asarray(r)[..., None]
    theta = np.asarray(theta)[..., None]
    dr = -y * np.sin(theta) + (y**2) * np.cos(theta) ** 2 / (2 * r)
    return np.exp(-1j * k * dr) / np.sqrt(len(y))


def ff_response(theta, y, lam):
    """Far-field (planar-wave) array response vector, unit norm.

    a_n(theta) = exp(+j k y_n sin(theta)) / sqrt(N)
    """
    k = 2 * np.pi / lam
    theta = np.asarray(theta)[..., None]
    return np.exp(1j * k * y * np.sin(theta)) / np.sqrt(len(y))


# ---- consistent figure style -------------------------------------------
PALETTE = ["#3f51b5", "#e91e63", "#009688", "#ff9800", "#673ab7", "#607d8b"]


def style():
    import matplotlib.pyplot as plt

    plt.rcParams.update({
        "figure.dpi": 110,
        "savefig.dpi": 160,
        "savefig.bbox": "tight",
        "font.size": 11,
        "axes.grid": True,
        "grid.alpha": 0.3,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.prop_cycle": plt.cycler(color=PALETTE),
        "figure.facecolor": "white",
        "axes.facecolor": "white",
    })
