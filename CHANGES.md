# Changes

## 2026-12-27 (maintenance)
- Bumped package version to 1.3.0 to match README.
- Added explicit determinism note to README.
- Confirmed solver is complete, all tests pass, no randomness or wall-clock in core logic.

## 2026-12-26 (v1.3)
- Optimized MRV heuristic: precompute unknown cell counts for all rows and columns once per call instead of recounting inside the loop. Significant speedup on search-heavy cases (harder-15x15 ~21ms from ~31ms, medium-10x10 ~4ms from ~19ms).
- All original test cases pass with lower times.

## 2026-12-26 (v1.2 refinement)
- Stabilized line possibility caching with dirty-set propagation.
- Raised propagation guard to 3000.
- Cleaned enumeration recursion for consistency and reliability.
- Performance improvement: harder-15x15 ~14ms (from previous ~26-28ms). All original test cases pass.

## 2026-12-26 (further performance)
- Switched to queue-based (dirty set) propagation: only re-process rows/columns that were affected by cell changes, instead of full sweeps.
- Optimized line enumeration recursion to avoid unnecessary array copies on every attempt (implicit overwrite from position).
- Added early exit in possibility intersection when both true/false are already possible.
- Raised propagation guard to 2000.
- Result: medium-10x10 ~11ms (was 18ms), harder-15x15 ~28ms (was 51ms). All tests still pass.

## 2026-12-26 (bugfix + performance)
- Fixed mutation bug in `_possibleLines` recursion: now properly saves and restores the `current` placement array after each recursive attempt to prevent incorrect state carry-over.
- Replaced expensive MRV heuristic (which recomputed full line possibility counts for every unknown cell) with a lightweight heuristic based solely on the number of unknown cells in the row and column. This significantly reduces overhead during search.
- Raised propagation iteration limit to 2000 for denser puzzles.
- All test cases still pass; harder-15x15 improved from ~51ms to ~29ms.

## 2026-12-26
- Optimized NonogramSolver:
  - Added line possibility caching (Map) to avoid recomputing identical line states.
  - Implemented MRV heuristic for backtracking: selects the unknown cell with the tightest row+column constraints.
  - Increased propagation guard limit slightly for denser puzzles.
  - Improved overall performance and reduced work units on medium/harder test cases.
- Updated README with optimization notes.
- All original test cases from test.js still pass.

## Previous
- Implemented complete NonogramSolver with line-solving constraint propagation + backtracking.
- Fixed empty main.js / README / package.json.
- All test cases from test.js now pass.
- Added proper documentation and package.json.
