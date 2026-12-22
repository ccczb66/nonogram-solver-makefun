# Nonogram Solver (Improved v45)

Optimized hybrid constraint-propagation nonogram solver with fully iterative DP line solving, adaptive work budgets, smarter probing on high-constraint cells, and refined most-constrained heuristics for better practical speed.

## Improvements in v45
- Special-cased single-block lines for faster solving
- Reduced work budget and probe limits for better practical performance
- Tighter heuristics and early pruning in DFS
- Minor optimizations in propagation and guessing
- Pure JavaScript, zero dependencies, high correctness and improved practical speed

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
