# Nonogram Solver (Improved v43)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), adaptive work budgets, smarter probing on high-constraint cells, and refined most-constrained heuristics for better practical speed.

## Improvements in v43
- Higher adaptive maxWork for larger grids (cells * 250k, higher cap).
- Smarter and more aggressive probing: higher probe limits and better cell prioritization by density + complexity.
- Refined heuristic scoring with stronger weights on unknowns, density, edges, and complexity.
- Increased DFS depth limit and propagation iteration limits for harder puzzles.
- Minor performance tweaks in loops and snapshot handling.
- Pure JavaScript, zero dependencies, high correctness and improved practical speed on medium/large grids.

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
