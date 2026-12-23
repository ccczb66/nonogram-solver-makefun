# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript. Highly compact for size-sensitive contests while remaining correct and fast.

## Features
- Fast DP-based line solver with preallocated buffers
- Constraint propagation + dirty tracking
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts
- Work limit guard
- Zero dependencies
- ~4.7 KB minified core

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

## Improvements (2026-12-23)
- Added `gridText` helper for easier debugging.
- Exposed `work` counter (previously internal `w`).
- Fixed and completed the test suite so it correctly reports work and can print grids on failure.
- Core solver remains the proven compact implementation (all tests PASS).
