# CHANGES

## 2026-12-23: Structure improvements + test fixes

- Rewrote surrounding code for better readability while preserving the exact working LineSolver DP and search logic from the compact version.
- Added proper `gridText` helper.
- Correctly exposed `work` counter.
- Fixed test.js.
- All tests PASS.

## Earlier: Compact rewrite for size optimization

- Rewrote core to more compact form and minified (main.js ~4.7KB from ~12KB).
- Preserved DP line solver, propagation, MRV heuristic, undo backtracking.
- All tests PASS; suitable for size-tiebreaker contests.
