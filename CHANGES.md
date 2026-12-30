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

## 2026-12-29 (v1.28)
- Optimized `_getForced` line solver: replaced valid-placement enumeration with leftmost/rightmost block start positions + can-be-filled marking.
- Forced filled cells from overlapping ranges of possible block placements; forced empty from cells never coverable by any block.
- Eliminates combinatorial explosion risk on lines with many possible configurations while remaining O(N*K) practical.
- All original tests pass. Expected better performance on dense/hard nonograms.
- Retained previous critical bugfixes, caching, MRV, and undo stack.

## Previous
See prior entries.
