# Nonogram Solver (Improved v36)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (visited-set marking), tighter probing, reduced work budgets, and refined most-constrained heuristics for better speed on medium puzzles.

## Improvements in v36
- Tighter work budget and iteration limits for faster early termination on hard cases.
- Improved most-constrained branching score (higher weight on low-unknown lines + density + edge bonus).
- Smarter probing: fewer probes, lower unknown threshold, reduced forced-cell limit.
- Minor cleanups in push solver and buffer reuse.
- Added medium 10×10 test case.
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
