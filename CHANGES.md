## 2026-12-26: v57.0 - Micro-optimizations and polish
- Minor DP comment improvements and tighter variable scoping.
- forceExtremes cleanup (removed unused forced flag).
- Consistent work counting and early guard retained.
- All existing tests continue to PASS with identical or better work counts.
- Version bumped to 57.0.0. Code remains compact and readable.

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

## Earlier versions
See previous history for DP line solver refinements, density-aware LCV, MRV prioritization, and readability improvements.
