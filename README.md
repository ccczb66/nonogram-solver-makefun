# Nonogram Solver (Improved v34)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback, tighter probing, reduced work budgets, and refined heuristics for better speed on medium puzzles.

## Improvements in v34
- Hybrid line solver: fast left-right push extremes for quick forcing, falling back to optimized DP when needed.
- Reduced max probes and forced counts for less overhead.
- Tighter work limits and iteration caps scaled to puzzle size.
- Slightly adjusted MRV-style scoring and density thresholds.
- Pure JavaScript, zero dependencies, high correctness and improved speed.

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
