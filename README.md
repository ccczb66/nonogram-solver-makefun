# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver with preallocated buffers
- Constraint propagation + dirty tracking
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts
- Work limit guard
- Zero dependencies
- Cleaner, more readable source (core logic preserved)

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
- Improved structure and readability while keeping the proven DP line solver + propagation + MRV + undo algorithm.
- Fixed and completed the test suite (`gridText`, correct `work` exposure).
- All original tests PASS.
