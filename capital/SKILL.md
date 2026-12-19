---
name: capital-watch
description: Extend and validate the Capital offline trading simulator for FIT 4.
---
Read AGENTS.md, the root watch references and README first. Keep engine state out of reactive page data. Use a single auction path for live and catch-up ticks. Reuse submit and fill for strategy orders. Never read the final candle before processing its predecessors. Preserve persisted identifiers and update vault migrations with fixtures. Run node capital/tools/check.cjs at repo root. Follow .github/workflows/capital.yml for SDK build and simulator verification. Keep signed artifacts private.

Run tools/icon.py from the repository root as python3 capital/tools/icon.py before building. It generates all watch graphics including common/fin. Use 32 px square icons and solid black and charcoal surfaces. Validate the PNG and corresponding BGRA payloads. Keep the SDK APP for hmlwsim. Check the default JS path, entry, version, pack.info, icons and resources.index on the distinct FA7 HAP before private signing.
