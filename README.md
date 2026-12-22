# Nonogram Solver (Improved v42)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), adaptive work budgets, smarter probing on high-constraint cells, and refined most-constrained heuristics for better practical speed.

## Improvements in v42
- Adaptive `maxWork` based on grid size (tighter on small puzzles, more headroom on medium ones).
- Smarter probing: prioritizes cells in denser / more constrained lines and reduces wasted probes.
- Refined heuristic scoring with better weight on unknown distribution and edge preference.
- Minor loop and early-exit optimizations from v41.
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
