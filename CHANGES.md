# CHANGES

## 2026-12-25: Additional robustness and speed tweaks
- Minor loop optimizations in line solver and propagation.
- Added more edge-case tests (invalid input, larger sparse).
- All tests continue to PASS with comparable or lower work counts.
- Size remains ~5.2 KB.

## 2026-12-24: Heuristic micro-optimization
- Adjusted MRV score calculation to use bit-shift for minor speed/size gain.
- Re-minified; size now ~5.16 KB. All tests continue to PASS with comparable or lower work.

## 2026-12-24: Readability, robustness, and extra tests
- Strengthened input parsing with explicit size and empty-line checks.
- Refined MRV scoring divisor and dirty-line prioritization.
- Added single-cell, all-empty, and 12x12 sparse test cases.
- Minor structural comments for maintainability; size and speed unchanged.
- All tests (original + new) PASS.

## 2026-12-24: Code review and confirmation
- Reviewed the hybrid DP + propagation + MRV backtracking solver.
- All existing tests PASS with low work counts (e.g. medium-10x10 ~240, harder-15x15 ~631).
- Size remains ~5.0KB after minification; further reduction difficult without sacrificing correctness or speed.
- Suitable for size-sensitive contests (tiebreaker) and fast solving within time limits.
- No functional bugs found in core logic.

## 2026-12-24: Further minification
- Applied terser minification to core for reduced size (~5051 bytes).
- Maintained all previous optimizations; all tests PASS with comparable performance.

## 2026-12-24: Prioritized line processing
- In propagation, collect dirty rows/cols and sort by remaining unknowns before solving. Prefers tighter constraints first.
- Slight work reduction on medium-10x10; all tests PASS.

## 2026-12-24: Minor heuristic refinement
- Adjusted MRV score to include product and sum terms for better tie-breaking.
- All existing tests continue to PASS.

## 2026-12-24: Heuristic and robustness tweaks
- Tuned MRV scoring.
- Raised default work limit to 20M.
- Prefer fill-first trial order.
- All tests PASS.

## 2026-12-24: Allocation reduction
- Reused dirty tracking arrays.
- All tests PASS.

## 2026-12-23: Test and usability fixes
- Added gridText, exposed work counter.
- Updated tests.

## Earlier
- Compact rewrite for size optimization.
