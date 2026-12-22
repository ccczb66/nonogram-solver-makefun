# Nonogram Solver (Improved v40)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), tighter probing, reduced work budgets, and refined most-constrained heuristics for better speed on medium puzzles.

## Improvements in v40
- Refined branching score weights for more accurate most-constrained cell selection.
- Slightly tighter work budget and controlled probing limits.
- Minor optimizations in DP marking and dirty tracking.
- Pure JavaScript, zero dependencies, high correctness and better practical speed.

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
