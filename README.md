# Nonogram Solver (Optimized with Undo Backtracking + Density Heuristic + Incremental Tracking)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver (forward/backward placement tables)
- Constraint propagation to fixed point with dirty-line tracking
- Most-constrained variable branching with recursive DFS
- **Undo-based backtracking** (no full grid copies — much faster & lower memory on hard puzzles)
- **Incremental unknown counts** for O(1) cell selection
- Improved heuristic: min unknowns with product tie-breaker + density-based first-try preference
- Work limit + time limit guards
- Robust input validation (including total filled-cells consistency)
- Returns null on failure within limits
- Zero dependencies
- Correctness verified on multiple test cases including harder 15x15 and 8x8
- **Preallocated DP buffers** in LineSolver to reduce GC pressure on large/hard puzzles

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

## Improvements (latest)
- Preallocated arrays in LineSolver (fwd/bwd/pref/can*) for lower allocation overhead
- Early rejection of inconsistent puzzles (row total != col total)
- Density heuristic refined to average > 0.5
- Incremental row/col unknown tracking (faster most-constrained selection)
- Time limit guard alongside work limit
- CLI reports work count
- Additional test cases
- Maintained full correctness
