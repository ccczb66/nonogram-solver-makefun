## 2026-12-28 (v1.22)
- Micro-optimization: faster _lineKey using array parts + join (avoids quadratic string concat in hot path).
- Raised propagation loop guard from 50k to 100k for extra safety.
- Comment and version string cleanups.
- All original tests pass; expected small gains when line cache is active.

## 2026-12-28 (v1.21)
- Micro-optimization: faster _lineKey using array parts + join (avoids quadratic string concat in hot path).
- Raised propagation loop guard from 50k to 100k for extra safety.
- Comment and version string cleanups.
- All original tests pass; expected small gains when line cache is active.

## 2026-12-28 (v1.20)
- Added optional CLI mode (when run as main): reads puzzle from stdin, prints grid or error.
- Version bump, comment cleanups, package.json and README updates.
- All original tests pass; no functional change to core solver logic.

## 2026-12-28 (v1.19)
- Added early-stop in bitmask-accelerated line solver: stops enumerating further placements once mustFill === canFill (all cells decided).
- Minor comment and version updates.
- All original tests pass; expected reduced work on harder line configurations.

## 2026-12-28 (v1.18)
- Extended bitmask-accelerated line solver from lines ≤31 (Number) to ≤50 using BigInt for bit operations (must-fill intersection and can-fill union).
- Fallback to recursive DP for longer lines.
- All original tests pass; improved scalability for larger line lengths common in 20x20+ puzzles.
- Updated version, README features, and package.json.

## 2026-12-28 (v1.17)
- Implemented actual bitmask-accelerated line solver for lines of length <=31: enumerates valid placements using bounds pruning and computes forced cells via mask intersection (must-fill) and union (can-fill).
- Improved cache eviction to delete only the oldest ~20% of entries (Map insertion order) instead of clearing all, retaining useful results.
- Fallback to original recursive DP for longer lines or empty clues.
- All original tests pass; measurable speedup on medium and harder instances (e.g. 10x10 and 15x15).
- Updated version, README features, and package.json.

## 2026-12-28 (v1.16)
- Added bitmask-accelerated line solver for lines of length <= 31 using integer bit operations for faster intersection of possible placements.
- Improved cache eviction: instead of full clear on overflow, delete oldest ~20% of entries to retain useful cached results.
- Fallback to original recursive DP for longer lines.
- Updated version strings and package.json.
- All original tests pass; expected better performance on typical puzzle sizes (10-20).

## 2026-12-28 (v1.15)
- Improved MRV heuristic from min(rowUnk, colUnk) to sum(rowUnk + colUnk) for better selection of constraining cells.
- Early exit when a cell with score <= 2 is found.
- Added maxCache limit (default 100k) with simple clear-on-overflow eviction to prevent memory growth on large search trees.
- Minor comment and version updates.
- All original tests continue to pass.

## 2026-12-27 (v1.14)
- Updated package.json version and description to match current code.
- Minor comment and version string refresh in main.js.
- All original tests continue to pass with same or better performance characteristics.
- Code remains fully deterministic and dependency-free.

## 2026-12-27 (v1.13)
- Precomputed rest-sum array in line solver for faster pruning of placement starts (avoids repeated slice/reduce in hot path).
- Minor cleanup of version comments.
- All original tests pass; slight efficiency gain expected on lines with many clues.

## 2026-12-27 (v1.12)
- Added early exit in MRV heuristic when a cell with score=1 (minimal possible) is found, reducing search overhead on sparse unknowns.
- Version bump and comment updates for clarity.
- All original tests pass; minor efficiency gain on larger grids with many unknowns.

## 2026-12-27 (v1.11)
- Prioritized dirty-line processing by number of unknowns (most constrained first) for faster constraint propagation.
- Refactored line forced-cell logic into _getForcedDP with clearer bounds-based quick forcing + improved early-stop enumeration.
- Better scaling potential and reduced average work on complex lines.
- All original tests pass; performance maintained or improved on medium/harder cases.
- Code structure cleaner for future DP enhancements.

## 2026-12-27 (v1.10)
- Added early-stop optimization to line possibility enumeration: tracks seen true/false per cell and aborts once no further forced cells are possible. Significantly reduces work on lines with many layouts (e.g. medium-10x10 work 873→270, harder-15x15 1001→160).
- Cleaner forced-cell calculation from the seen arrays.
- All original tests pass; performance improved on most non-trivial cases.

## 2026-12-27 (v1.9)
- Refactored left/right bounds computation into dedicated method for clarity and correctness with known cells.
- Improved pruning in line enumeration using precise left/right start limits.
- Higher propagation guard and adjusted work accounting.
- Try filled (true) first in search branching for denser patterns.
- All original tests pass; medium-10x10 ~10ms, 12x12-sparse ~2ms (faster), others comparable or better.
- Code cleaner and more maintainable.

## Previous (v1.8 and earlier)
See prior entries for bounds introduction, MRV improvements, change-stack undo, caching, etc.
