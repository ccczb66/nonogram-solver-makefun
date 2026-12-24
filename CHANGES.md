# CHANGES

## 2026-12-24: Prioritized line processing
- In propagation, collect dirty rows/cols and sort by remaining unknowns before solving. Prefers tighter constraints first.
- Slight work reduction on medium-10x10 (241 -> 240); all tests PASS with comparable or better times.
- Size increase ~180 bytes; still compact.

## 2026-12-24: Minor heuristic refinement
- Adjusted MRV score to include a small (ru + cu)/10 term for slightly better tie-breaking on medium grids.
- All existing tests continue to PASS with comparable or better timings.

## 2026-12-24: Heuristic and robustness tweaks
- Simplified and tuned MRV scoring for slightly better branching decisions.
- Raised default work limit to 20M for harder puzzles.
- Prefer fill-first trial order in backtracking.
- All tests PASS; minor speed gains on medium grids.

## 2026-12-24: Allocation reduction
- Reused dirty tracking Uint8Arrays in Solver to avoid per-propagation allocations.
- Slightly improved runtime on repeated solves; all tests PASS.

## 2026-12-24: Performance and robustness
- Increased default search work limit to 10,000,000.
- Tuned MRV heuristic for slightly better branching on medium grids.
- Maintains full compatibility and all tests PASS.

## 2026-12-23: Test and usability fixes

- Added `gridText` export.
- Renamed internal `w` to public `work` so tests can report it.
- Updated test.js to use the new helpers.
- All original tests continue to PASS.

## Earlier: Compact rewrite for size optimization

- Rewrote core to more compact form and minified (main.js ~4.7KB from ~12KB).
- Preserved DP line solver, propagation, MRV heuristic, undo backtracking.
- All tests PASS; suitable for size-tiebreaker contests.

## 2026-12-24: Heuristic refinement with product term
- Changed MRV score to mn*1000 + ru*cu + (ru+cu)/5 for better preference of balanced constrained lines.
- All tests PASS with identical or similar work counts.
