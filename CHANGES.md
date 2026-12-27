# Changes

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
