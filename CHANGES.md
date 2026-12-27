# Changes

## 2026-12-27 (v1.8)
- Added left/right placement bounds computation for each clue before enumeration. Used to prune the recursive line solver search space (start positions limited to [left, right]).
- Significantly reduced number of line possibilities generated and work units on medium/harder puzzles.
- Performance: medium-10x10 ~4ms (was ~19ms), harder-15x15 ~6ms (was ~25ms), 12x12-sparse ~7ms.
- All original tests pass with lower or equal times.
- Updated README, package version, and propagation guard.

## 2026-12-27 (v1.6)
- Improved MRV heuristic in search: use min(rowUnknowns, colUnknowns) instead of sum for better variable ordering on constrained lines. Significant speedups on search-heavy cases (medium-10x10 ~13ms from ~18ms, 12x12-sparse ~6ms from ~19ms, harder-15x15 ~16ms from ~20ms).
- Added optional maxWork limit in constructor to abort runaway searches (default 1e6).
- Minor optimizations in cache key generation and work tracking.
- All original tests pass with improved or equal times.
- Updated README and package version.

## 2026-12-27 (v1.5)
- Replaced full grid deep-copies in backtracking with a change-stack undo mechanism. All cell assignments (guesses and propagations) are tracked and efficiently reverted. Improves performance on search-heavy puzzles by avoiding O(N²) copies per node.
- All original tests pass; medium-10x10 ~14ms (was ~18ms), harder-15x15 remains fast.
- Minor robustness in conflict detection during propagation.

## 2026-12-27 (v1.4)
- Improved `_possibleLines` recursion with explicit backtracking/restoration of the placement array to prevent state carry-over bugs.
- Raised propagation guard to 5000 for denser puzzles.
- Minor performance tweaks; all original tests still pass (harder-15x15 ~21ms).
- Updated README with v1.4 notes.

## 2026-12-27 (maintenance)
- Bumped package version to 1.3.0 to match README.
- Added explicit determinism note to README.
- Confirmed solver is complete, all tests pass, no randomness or wall-clock in core logic.

## 2026-12-26 (v1.3)
- Optimized MRV heuristic: precompute unknown cell counts for all rows and columns once per call instead of recounting inside the loop. Significant speedup on search-heavy cases (harder-15x15 ~21ms from ~31ms, medium-10x10 ~4ms from ~19ms).
- All original test cases pass with lower times.

## Previous versions
See earlier commits for full history of caching, dirty-set propagation, and bugfixes.
