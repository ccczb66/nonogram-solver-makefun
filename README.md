# Nonogram Solver (Improved v44)

Optimized hybrid constraint-propagation nonogram solver with fully iterative DP line solving, adaptive work budgets, smarter probing on high-constraint cells, and refined most-constrained heuristics for better practical speed.

## Improvements in v44
- Fully iterative line solver (no recursion in DP) for better performance and stack safety.
- Higher adaptive maxWork incorporating clue complexity.
- Smarter and more aggressive probing: higher probe limits and better cell prioritization.
- Refined heuristic scoring with stronger weights.
- Increased DFS depth limit.
- Minor performance tweaks and edge-case handling.
- Pure JavaScript, zero dependencies, high correctness and improved practical speed.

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
