# CHANGES

## 2026-12-23: Readability and test fixes

- Unminified and rewrote main.js for clarity and maintainability (kept core DP + propagation + MRV + undo logic).
- Exposed `work` property correctly.
- Added `gridText` helper.
- Fixed test.js imports and logging.
- All tests still PASS.

## Earlier: Compact rewrite for size optimization

- Rewrote core to more compact form and minified (main.js ~4.7KB from ~12KB).
- Preserved DP line solver, propagation, MRV heuristic, undo backtracking.
- All tests PASS; suitable for size-tiebreaker contests.
