# CHANGES

## 2026-12-25: Polish and documentation
- Clarified comments in LineSolver explaining the possible-filled/possible-empty method for forced cells.
- Removed redundant canReach[0] assignment (overwritten immediately).
- All tests continue to PASS; performance stable on contest-sized puzzles.
- Version bumped to 50.3.0.

## 2026-12-25: Major readability refactor
- Rewrote main.js with clear variable names, detailed comments on DP line solver (forward/backward), propagation with prioritization, and MRV backtracking.
- Added early exit in most-constrained variable selection when a cell with min(row/col unknowns)=1 is found.
- All tests continue to PASS with comparable work counts.
- Code size increased to ~12 KB but vastly more maintainable.

## Earlier
- Multiple rounds of heuristic tuning, minification, and test expansion.
- Compact hybrid solver established.
