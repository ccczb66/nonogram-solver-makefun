## 2026-12-26: v56.0 - Iterative extremes + density-extremeness MRV
- forceExtremes now loops to fixed point.
- mostConstrained score includes density extremeness (min(d, 1-d)).
- Early hard work guard in propagate.
- Tests still all PASS; some work counts improved.
- Version bumped to 56.0.0.


# CHANGES

## 2026-12-25: v55.0 - Extreme-density early forcing
- Added forceExtremes during propagation: if remaining needed is 0 or equals remaining unknowns on a line, force all UNKNOWN cells accordingly.
- Changes from forcing are tracked for correct undo in backtracking.
- Improves pruning on sparse/dense patterns; work counts reduced on several test cases (simple puzzles often 0 work).
- All tests PASS; size ~15 KB. Version bumped to 55.0.0.

## 2026-12-25: v54.0 - Review polish and density notes
- Updated version after full review of DP + propagation + MRV pipeline.
- Added notes on extreme density cases for potential future early pruning.
- All existing tests continue to PASS; performance unchanged.
- Version bumped to 54.0.0.

## 2026-12-25: v53.0 - Remaining-density LCV and early checks
- Track incremental filled counts per row/column.
- Branching uses remaining density (remaining needed / remaining unknowns) for both row and column, averaged for LCV order.
- Added early contradiction if filled exceeds needed during propagation.
- Updated undo to correctly restore filled counts.
- All tests PASS; potentially better pruning on mixed-density puzzles.
- Version bumped to 53.0.0. Size ~13.6 KB.

## 2026-12-25: v52.0 - Better density-aware LCV heuristic
- Updated branching order to use average of row and column clue densities for more accurate least-constraining value preference.
- Helps prune inconsistent branches earlier on mixed-density puzzles.
- All tests continue to PASS with comparable or slightly better performance.
- Version bumped to 52.0.0.

## 2026-12-25: v51.0 - Early checks and density-aware branching
- Added early minimum space check in LineSolver (sum(clues) + gaps > length => impossible).
- Renamed mustFilled/mustEmpty to canFilled/canEmpty for accuracy (they track possibility).
- Density-aware branching order: prefer FILLED first if row has high clue density (>0.5).
- All tests continue to PASS; performance comparable, better pruning on inconsistent puzzles.
- Version bumped to 51.0.0.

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
