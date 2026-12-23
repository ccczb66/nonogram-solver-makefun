# Nonogram Solver (Optimized with Undo Backtracking + Density Heuristic)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver (forward/backward placement tables)
- Constraint propagation to fixed point with dirty-line tracking
- Most-constrained variable branching with recursive DFS
- **Undo-based backtracking** (no full grid copies — much faster & lower memory on hard puzzles)
- Improved heuristic: min unknowns with product tie-breaker + density-based first-try preference
- Robust input validation
- Returns null on failure within work limit
- Zero dependencies
- Correctness verified on multiple test cases including harder 15x15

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
- Added density-based branching preference (try filled first on high-fill lines) for potentially fewer branches on dense puzzles
- Precomputed row/col fill densities
- Added harder 15x15 test case (all single-cell alternating pattern)
- Maintained full correctness; work counts similar or better on several cases
