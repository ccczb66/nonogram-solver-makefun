# Nonogram Solver (Improved v37)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), tighter probing, reduced work budgets, and refined most-constrained heuristics for better speed on medium puzzles.

## Improvements in v37
- Further refined most-constrained branching score with higher weights on density and complexity.
- Reduced probing frequency and forced-cell limit for lower overhead on medium puzzles.
- Tighter work budget for faster termination.
- Minor performance gains on existing test suite (e.g. heart-ish and medium cases faster).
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
