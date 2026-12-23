# Nonogram Solver (Optimized with Undo Backtracking)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver (forward/backward placement tables)
- Constraint propagation to fixed point with dirty-line tracking
- Most-constrained variable branching with recursive DFS
- **Undo-based backtracking** (no full grid copies — much faster & lower memory on hard puzzles)
- Improved heuristic: min unknowns with product tie-breaker + density preference
- Clue sum consistency validation on input
- Robust input validation
- Returns null on failure within work limit
- Zero dependencies
- Correctness verified on multiple test cases

## Usage
```bash
node main.js < puzzle.txt
# or
npm start < puzzle.txt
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

## Improvements (this update)
- Added clue sum consistency check (row total filled == col total filled) to catch invalid puzzles early
- Refined branching heuristic with density preference for slightly better search order
- Added test case for sum mismatch error
- Updated documentation
- Maintained full correctness on all existing tests

Previous improvements:
- Replaced full-grid snapshots with change-undo log for significantly better performance and lower memory usage on puzzles requiring deep backtracking
- Increased default work limit to 5e6
- Slightly refined branching heuristic
- Cleaner propagation return value with change tracking
