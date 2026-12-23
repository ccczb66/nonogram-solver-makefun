# CHANGES

## 2026-12-23: Test and usability fixes

- Added `gridText` export.
- Renamed internal `w` to public `work` so tests can report it.
- Updated test.js to use the new helpers.
- All original tests continue to PASS.

## Earlier: Compact rewrite for size optimization

- Rewrote core to more compact form and minified (main.js ~4.7KB from ~12KB).
- Preserved DP line solver, propagation, MRV heuristic, undo backtracking.
- All tests PASS; suitable for size-tiebreaker contests.
