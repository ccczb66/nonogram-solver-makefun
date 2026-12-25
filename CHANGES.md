# CHANGES

## 2026-12-25: Major readability refactor
- Rewrote main.js with clear variable names, detailed comments on DP line solver (forward/backward), propagation with prioritization, and MRV backtracking.
- Added early exit in most-constrained variable selection when a cell with min(row/col unknowns)=1 is found.
- All tests continue to PASS with comparable work counts.
- Code size increased to ~12 KB but vastly more maintainable.

## 2026-12-25: Further analysis and minor robustness
- Reviewed core algorithm (DP line solver + prioritized propagation + MRV backtracking).
- Confirmed all tests PASS with low work counts (medium-10x10 ~240, harder-15x15 ~631).
- All existing and edge-case tests continue to PASS.
- Size remains ~5.2 KB; suitable for both size and speed focused nonogram contests.

## 2026-12-25: Additional robustness and speed tweaks
- Minor loop optimizations in line solver and propagation.
- Added more edge-case tests (invalid input, larger sparse).
- All tests continue to PASS with comparable or lower work counts.
- Size remains ~5.2 KB.

## 2026-12-24: Heuristic micro-optimization
- Adjusted MRV score calculation to use bit-shift for minor speed/size gain.
- Re-minified; size now ~5.16 KB. All tests continue to PASS with comparable or lower work.

## Earlier
- Multiple rounds of heuristic tuning, minification, and test expansion.
- Compact hybrid solver established.
