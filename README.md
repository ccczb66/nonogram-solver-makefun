# Nonogram Solver (Further Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript.

## Features
- Fast DP-based line solver (forward/backward placement tables)
- Constraint propagation to fixed point
- **Probing**: limited trial of uncertain cells to force more deductions before branching
- Most-constrained variable branching with DFS (improved heuristic: min(rowUnk, colUnk), then tighter)
- Returns null on failure within work limit (instead of incorrect grid)
- Zero dependencies
- Correctness verified on multiple test cases including a larger one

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
- Added probing step (try both values on a few most-constrained cells; force if one leads to contradiction)
- Refined cell selection heuristic
- Added input validation and clue sum checks
- More test cases
- Cleaned version number and README
- Slightly higher default work limit and better early contradiction detection
