# Nonogram Solver (Compact Optimized)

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

## Improvements
- Significant size reduction (~12 KB → ~4.7 KB) via compact rewrite + minification while preserving correctness and performance on test suite.
- All original tests continue to PASS.
