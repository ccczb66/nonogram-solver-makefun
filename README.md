# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver (forward/backward placement tables)
- Constraint propagation to fixed point
- Most-constrained variable branching with recursive DFS (optimized heuristic with early exit)
- Efficient unknown counting for cell selection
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
- Optimized mostConstrainedCell: precompute row/col unknowns in O(WH), early exit on score=1
- Switched to recursive backtracking (cleaner, still efficient for typical sizes)
- Increased default work limit
- Minor cleanups
