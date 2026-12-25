# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript. Highly compact for size-sensitive contests while remaining correct and fast. Now with significantly improved readability and better pruning.

## Features
- Fast DP-based line solver with preallocated buffers and clear logic
- Constraint propagation + dirty tracking with priority (sort by remaining unknowns)
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts and filled counts
- Remaining-density aware LCV branching
- Extreme-density early forcing (density 0 or 1 forces all remaining cells)
- Work limit guard (default 20M operations)
- Zero dependencies
- Well-commented, readable code (~15 KB)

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

## Latest Improvements (2026-12-25 v55.0)
- Added extreme-density early forcing: when remaining needed equals 0 or remaining unknowns, force all remaining cells to empty or filled respectively, with proper change tracking for undo.
- Reduces work on many puzzles (e.g. simple patterns finish with 0 work); all tests PASS with comparable or better performance.
- Version bumped to 55.0.0.

## Earlier Improvements
See CHANGES.md for history.
