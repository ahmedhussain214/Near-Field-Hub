---
title: "Near-Field Localization Applications"
description: "Where single-anchor near-field localization can be used: indoor positioning with one access point, factories, vehicles and drones, RIS-aided positioning and sensing with communication arrays."
---

# Near-Field Localization Applications

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 4 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    A map of where near-field localization with a single large array is useful, and what each application needs.

---

| Application | Why the near field helps | Typical setting |
|---|---|---|
| **Indoor positioning with one access point** | full position from one AP, no multi-AP synchronisation | mmWave/sub-THz AP with a 0.3–1 m array, users within 10 m |
| **Smart factories and warehouses** | centimetre tracking of robots and tools, narrowband pilots | ceiling-mounted large arrays, dense machines |
| **Vehicles, platooning and parking** | short-range, high-accuracy relative positioning | arrays across the vehicle front or side |
| **Drones and UAV landing** | precise relative position from a single ground array | pads or base stations with large panels |
| **RIS-aided positioning** | a reconfigurable surface is a huge aperture close to users | RIS on walls; users in its near field |
| **Integrated sensing and communication** | the communication array also locates passive objects | XL-MIMO base stations at FR3/mmWave |
| **XR and human–computer interaction** | sub-centimetre hand/device tracking | headsets and consoles with large arrays |

## Common requirements

- **Array calibration** to a fraction of a wavelength across the whole aperture.
- **Synchronisation** only within the array, not between anchors: this is the key practical advantage.
- **Models** that include element patterns, partial visibility and multipath, because large arrays see the user from very different angles.
- **Fusion** with motion models and inertial sensors for robust tracking ([Part 3](kalman-filter.md)).

## Further reading

- See the [reading list](../../papers.md).
