# Nonogram Solver (Further Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver (forward/backward placement tables)
- Constraint propagation to fixed point
- Most-constrained variable branching with recursive DFS
- Improved heuristic: min unknowns with product tie-breaker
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
- Added input validation and better error messages in CLI
- Improved mostConstrainedCell heuristic with product tie-breaker for better branching
- Increased default work limit to 2e6
- Cleaner code structure and minor cleanups
- Slightly better performance on medium puzzles
