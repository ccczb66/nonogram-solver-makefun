# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript. Highly compact for size-sensitive contests while remaining correct and fast. Now with significantly improved readability and better pruning.

## Features
- Fast DP-based line solver with preallocated buffers and clear logic
- Constraint propagation + dirty tracking with priority (sort by remaining unknowns)
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts and filled counts
- Remaining-density aware LCV branching + density-extremeness-aware MRV
- Iterative extreme-density early forcing (density 0 or 1 forces all remaining cells, repeated to fixed point)
- Work limit guard (default 20M operations)
- Zero dependencies
- Well-commented, readable code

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

## Latest Improvements (2026-12-26 v56.0)
- Made forceExtremes iterative until fixed point for stronger early pruning.
- Enhanced MRV scoring with density-extremeness term (prefer lines closer to fully forced).
- Added hard work guard inside propagate.
- All tests PASS; work reduced on several cases (e.g. 12x12-sparse 1437→649).
- Version bumped to 56.0.0.

## Earlier Improvements
See CHANGES.md for history.
