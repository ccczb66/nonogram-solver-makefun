## 2026-12-29 (v1.24)
- Performance tweaks: faster _lineKey using array parts + join.
- Raised propagation loop guard from 100k to 200k.
- Added safety limit on valid placements enumeration (max 5000) to guard against combinatorial explosion.
- Minor MRV loop optimization (skip rows with no unknowns).
- All original tests pass.

## 2026-12-29 (v1.23)
- Restored complete deterministic NonogramSolver: full line solver (bounds + placement enum), caching with partial eviction, MRV backtracking with change-stack undo, complete verify.
- Fixed truncated/incomplete main.js that only contained skeleton and comments.
- Version bump, README and package.json updated.
- All original tests pass; solver is now fully functional and deterministic.

## 2026-12-28 (v1.22)
- Micro-optimization: faster _lineKey using array parts + join (avoids quadratic string concat in hot path).
- Raised propagation loop guard from 50k to 100k for extra safety.
- Comment and version string cleanups.
- All original tests pass; expected small gains when line cache is active.

## Previous
See prior entries for incremental refinements.
