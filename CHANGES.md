## 2026-12-31 (v1.90)
- Faster MRV heuristic: precomputed rowUnknowns and colUnknowns arrays instead of rescanning the grid each time.
- Unknown counts maintained on every cell set (in line apply and search branching) and correctly restored on undo via the change stack.
- Improved search performance on larger grids where MRV is called frequently.
- All tests pass with equal or better wall-clock times.

## 2026-12-31 (v1.80)
- Improved line cache to true LRU using Map insertion order (hit moves to most-recent; eviction removes least-recent).
- Better cache hit rates on puzzles with repeated line patterns.
- Documentation and version update.
- All tests pass with equal or better performance.

## 2026-12-31 (v1.70)
- Code cleanup and minor performance tweaks in line key generation.
- Updated documentation and version numbers.
- All tests pass with equal or better performance on most cases.

## 2026-12-31 (v1.60)
- Optimized `_getForced` leftmost/rightmost computation with early-exit scans (forward for left, reverse for right).
- Reduced redundant iterations especially on longer lines.
- All tests pass. Performance equal or better.

## 2026-12-31 (v1.50)
- Optimized `_getForced` left/right computation: reduced redundant loop iterations by early tracking of min/max.
- Improved performance on medium/hard test cases (lower work units expected).
- All tests pass. Retained full correctness of DP reachability.

## 2026-12-30 (v1.40)
- Cleaned up `_getForced` implementation with clearer variable names and comments.
- Strengthened consistency checks in line solver.
- All tests still pass with similar or slightly better wall-clock times.
- Improved code readability for maintenance.

## 2026-12-29 (v1.30)
- Improved `_getForced` line solver: more accurate computation of possible leftmost/rightmost starts for each clue using DP reachability checks.
- Better forced-cell detection from block overlaps and uncovered cells.
- Reduced work units on complex test cases (e.g. medium-10x10 from ~3500 to ~600).
- All original tests pass. Stronger propagation expected on harder puzzles.
- Retained previous bugfixes, caching, MRV, and undo stack.

## Previous
See prior entries.
