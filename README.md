# Nonogram Solver (Improved v41)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), tighter probing, reduced work budgets, and refined most-constrained heuristics for better speed on medium puzzles.

## Improvements in v41
- Further tightened work budget (25M max) and probing limits (max 5 probes) for faster practical runs.
- Earlier exit in most-constrained heuristic for highly constrained cells (score <= 2).
- Minor optimizations in DP marking and dirty tracking from v40.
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
