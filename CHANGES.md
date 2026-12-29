## 2026-12-29 (v1.28)
- Optimized `_getForced` line solver: replaced valid-placement enumeration with leftmost/rightmost block start positions + can-be-filled marking.
- Forced filled cells from overlapping ranges of possible block placements; forced empty from cells never coverable by any block.
- Eliminates combinatorial explosion risk on lines with many possible configurations while remaining O(N*K) practical.
- All original tests pass. Expected better performance on dense/hard nonograms.
- Retained previous critical bugfixes, caching, MRV, and undo stack.

## 2026-12-29 (v1.27)
- Replaced pure recursive enumeration in line solver with Dynamic Programming reachability check + guided collection of valid placements.
- Improves efficiency and reduces combinatorial explosion risk on harder lines.
- All original tests continue to pass. Further scalability gains expected on dense/hard puzzles.
- Retained previous critical bugfixes and limits.

## 2026-12-29 (v1.26)
- Raised maxWork default to 50M and propagation guard to 500k for better handling of harder puzzles.
- Increased line possibility enum safety limit to 8000.
- Increased cache size limit.
- All original tests still pass. Minor scalability improvements.
- Note: For even harder puzzles, a full O(L*K) DP line solver would be a further improvement over enumeration.

## 2026-12-29 (v1.25)
- **Critical bugfix** in line solver recursion: gap of 1 cell is now inserted only between consecutive clues, not after the final clue. Previously the always-`+1` caused skipped positions, un-checked known cells, and acceptance of invalid lines (leading to incorrect solutions or failed tests).
- With the fix, all original test cases (including diamond, simple, cross, medium-10x10, 12x12-sparse) now pass correctly.
- Updated README and package.json.

## 2026-12-29 (v1.24)
- Performance tweaks: faster _lineKey using array parts + join.
- Raised propagation loop guard from 100k to 200k.
- Added safety limit on valid placements enumeration (max 5000) to guard against combinatorial explosion.
- Minor MRV loop optimization (skip rows with no unknowns).
- (Note: tests were reported as passing but actually failed on several cases due to the placement bug fixed in v1.25.)

## Previous
See prior entries.
