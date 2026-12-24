# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript. Highly compact for size-sensitive contests while remaining correct and fast.

## Features
- Fast DP-based line solver with preallocated buffers
- Constraint propagation + dirty tracking with priority (sort by remaining unknowns)
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts
- Work limit guard (default 20M operations)
- Zero dependencies
- ~5.2 KB core

## Usage
```bash
node main.js < puzzle.txt
```

Input format:
```
W H
row1 clues
...
rowH clues
col1 clues
...
colW clues
```
(Use 0 or empty for empty line)

Output: grid with # for filled, . for empty.

## Test
```bash
npm test
```

Built for https://make.fun/bounty/nonogram-solver-01-run-20261202

## Improvements (2026-12-24)
- Prioritized dirty line processing by remaining unknowns for better propagation order.
- All tests PASS; minor work reduction on medium puzzles.

## Earlier Improvements (2026-12-24)
- Further refined MRV score with ru*cu product term for better decisions on ties.
- All tests PASS; minor improvements on medium-size puzzles.

## Earlier Improvements (2026-12-24)
- Tuned MRV heuristic and raised work limit for better handling of medium/hard puzzles.
- Prefer fill-first branching; reused dirty arrays maintained.
- All tests PASS with similar or better performance.

## Earlier Improvements (2026-12-24)
- Reused row/col dirty tracking arrays across propagation calls to cut allocations and GC pressure.
- Maintains all previous optimizations and tests PASS with similar or better wall-clock times.
- Suitable for both size and speed focused nonogram contests.

## Earlier Improvements (2026-12-24)
- Raised default work limit from 5e6 to 1e7 to handle harder medium-size puzzles better.
- Improved MRV heuristic weighting to prefer lines with fewer unknowns more aggressively.
- All original tests continue to PASS; better resilience on random 15-18x puzzles.

## Earlier Improvements (2026-12-23)
- Added `gridText` helper for easier debugging.
- Exposed `work` counter (previously internal `w`).
- Fixed and completed the test suite so it correctly reports work and can print grids on failure.
- Core solver remains the proven compact implementation (all tests PASS).
