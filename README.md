# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript. Highly compact for size-sensitive contests while remaining correct and fast. Now with significantly improved readability.

## Features
- Fast DP-based line solver with preallocated buffers and clear logic
- Constraint propagation + dirty tracking with priority (sort by remaining unknowns)
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts and filled counts
- Remaining-density aware LCV branching
- Work limit guard (default 20M operations)
- Zero dependencies
- Well-commented, readable code (~13.6 KB)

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

## Latest Improvements (2026-12-25 v53.0)
- Remaining-density LCV: tracks incremental filled counts and uses (remaining needed / remaining unknowns) for row+col average to decide try order.
- Early contradiction checks when filled exceeds needed during propagation.
- Correct undo for filled counts.
- All tests PASS; suitable for both size and speed focused nonogram contests.

## Earlier Improvements
See CHANGES.md for history.
