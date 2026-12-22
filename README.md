# Nonogram Solver (Improved v38)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), tighter probing, reduced work budgets, and refined most-constrained heuristics for better speed on medium puzzles.

## Improvements in v38
- Further refined most-constrained branching score with higher weights on density and complexity, adjusted edge bonus.
- Reduced probing frequency, forced-cell limit, and unknown threshold for lower overhead.
- Tighter work budget and iteration limits for faster termination on medium cases.
- Improved branching value order threshold.
- Minor performance gains on existing test suite (e.g. simple and medium-10x10 faster).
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
