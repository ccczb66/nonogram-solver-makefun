# Nonogram Solver (Improved v39)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), tighter probing, reduced work budgets, and refined most-constrained heuristics for better speed on medium puzzles.

## Improvements in v39
- Further refined branching score with balanced weights on unknowns, density, complexity, and edge bonus.
- Slightly more aggressive but controlled probing (higher max probes/forced cells, adaptive unknown threshold).
- Tighter work budget and iteration/depth limits for faster termination while maintaining correctness.
- Minor constant tweaks and early-exit optimizations in heuristics.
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
