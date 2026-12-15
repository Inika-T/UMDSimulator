---
name: building-evidence
description: Resume or verify a UMDSimulator building audit using its saved photographs, measured outline and matched game renders.
---

Find the building ID in `docs/buildings/ROUND3.md`. Read its dossier under `docs/buildings/r3/dossiers/`
and list `.audit/<id>/` and the scratch paths in the dossier. Check which spec edits are present. Continue
from the first missing artifact. The photo, floor-plan, viewpoint and independent-review criteria are in
`docs/buildings/ROUND3_BRIEF.md`.

- For missing geometry use `node tools/r3fetch.mjs <id>`. Reuse its `outline.txt`, scaled aerial and Facilities
  photo when already saved. Record measurement units and source. Distinguish footprint, roof and unit plans.
- For missing sources give the source finder a building ID and one question. Check the actual images against
  the address and orientation. Record blocked sources and any remaining gaps in the dossier.
- For changed geometry use `node tools/checkspecs.mjs <zone>` and the brief's browser lock. Use
  `tools/shoot.mjs --camrel` for a matched view and `tools/sidebyside.mjs` for a real/game comparison. Inspect
  the pair. Keep the camera coordinates, reference path, output path and outstanding mismatch in the dossier.
- Give the independent critic the saved comparison and dossier. Return one short line per ID to the coordinator.
