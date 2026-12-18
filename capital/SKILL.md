---
name: capital-watch
description: Extend and validate the Capital offline trading simulator for FIT 4.
---
Read AGENTS.md, the root watch references and README first. Keep engine state out of reactive page data. Use a single auction path for live and catch-up ticks. Reuse submit and fill for strategy orders. Never read the final candle before processing its predecessors. Preserve persisted identifiers and update vault migrations with fixtures. Run node capital/tools/check.cjs at repo root. Follow .github/workflows/capital.yml for SDK build and simulator verification. Keep signed artifacts private.
