---
title: "Near-Field Imaging Applications"
description: "Where near-field radar and microwave imaging are used today and where large arrays may take it: security screening, NDT, medical, automotive and imaging with communication infrastructure."
---

# Near-Field Imaging Applications

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    A map of where near-field imaging is used, what limits each application, and which techniques from this category it relies on.

---

| Application | Typical band | Aperture and distance | Techniques |
|---|---|---|---|
| **Security screening** (body scanners) | 10–40 GHz, sub-THz | 1–2 m aperture at ~1 m | wideband ω-k, MIMO, [near-field focusing](near-field-imaging.md) |
| **Non-destructive testing** (composites, welds, concrete) | 10–300 GHz | cm–m scans at cm distances | SAR scanning, back-projection |
| **Medical microwave imaging** (breast, stroke) | 0.5–10 GHz | antenna ring around the body | multistatic back-projection, inverse scattering |
| **Through-wall and short-range sensing** | 1–10 GHz | 0.5–2 m at a few metres | MIMO, [data cube](radar-data-cube.md), back-projection |
| **Automotive imaging radar** | 77–81 GHz | 10–20 cm virtual aperture | [MIMO virtual arrays](mimo-virtual-arrays.md), FFT processing |
| **Imaging with XL-MIMO / RIS** | FR3, mmWave, sub-THz | metre-scale arrays at metres | near-field resolution, [angle–Doppler](angle-doppler-imaging.md) |

## 1. Security screening

Millimetre-wave body scanners are the textbook near-field imager: a vertical scan (mechanical or electronic) of about 2 m, a
person about 1 m away, wideband operation, and the ω-k algorithm. The person is deep in the near field of the aperture, so the
images resolve millimetres. Current work targets walk-through systems with sparse MIMO arrays and sub-THz frequencies.

## 2. Non-destructive testing

Composite panels, pipes, welds and concrete are scanned at short range for voids, delamination and corrosion. The
penetration of microwaves through non-metallic materials, and the fine resolution of near-field SAR scanning, are the reasons to
use radar here rather than ultrasound or X-rays.

## 3. Medical imaging

Microwave imaging detects contrast in dielectric properties (for example between healthy and malignant tissue, or blood in the
brain). Arrays of antennas surround the body in its reactive and radiating near field. Because tissue scatters strongly, these
systems often go beyond back-projection to full **inverse scattering**.

## 4. Imaging with communication infrastructure

The newest and least mature application. Arrays built for communication (XL-MIMO base stations, RISs, distributed access
points) are large enough that users and objects within tens of metres are in their near field. That brings:

- fine cross-range resolution and **range from wavefront curvature** with narrowband signals ([near-field imaging](near-field-imaging.md));
- **Doppler diversity across the aperture** for moving objects ([angle–Doppler imaging](angle-doppler-imaging.md));
- the possibility of mapping the environment as a by-product of serving users (integrated sensing and communication).

The open problems are largely system-level: synchronisation and calibration across large or distributed apertures, sharing
time and frequency resources with communication, and image formation that scales to thousands of elements.

## Further reading

- See the relevant section of the [reading list](../../papers.md).
