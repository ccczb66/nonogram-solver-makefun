# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver (forward/backward placement tables)
- Constraint propagation to fixed point
- Most-constrained variable branching with DFS (improved heuristic)
- Returns null on failure within work limit (instead of incorrect grid)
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

## Improvements
- Refined LineSolver DP transitions for clarity and correctness
- Better cell selection heuristic (min unknowns across row/col)
- Explicit failure handling (returns null)
- Increased work limit
