# CHANGES

## 2026-12-23: Compact rewrite for size optimization

- Rewrote core to more compact form and minified (main.js ~4.7KB from ~12KB).
- Preserved DP line solver, propagation, MRV heuristic, undo backtracking.
- All tests PASS; suitable for size-tiebreaker contests.
