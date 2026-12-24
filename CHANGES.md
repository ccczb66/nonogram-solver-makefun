# CHANGES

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
