# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript. Highly compact for size-sensitive contests while remaining correct and fast.

## Features
- Fast DP-based line solver with preallocated buffers
- Constraint propagation + dirty tracking with priority (sort by remaining unknowns)
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts
- Work limit guard (default 20M operations)
- Zero dependencies
- ~5.16 KB core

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
- Strengthened input validation and early failure paths.
- Refined dirty-line priority sorting and MRV scoring for tighter constraints.
- Added extra edge-case and larger-grid tests (all PASS).
- Minor structural clarity while preserving ~5KB footprint and speed.
- All existing and new tests PASS with low work counts.
- Micro-optimized MRV score with bit-shift; re-minified to ~5.16 KB.

## Earlier Improvements
See CHANGES.md for history.
