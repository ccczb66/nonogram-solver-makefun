# Nonogram Solver (Improved v32)

Optimized constraint-propagation nonogram solver with enhanced performance, reduced memory copies in probing/DFS, refined work limits, and better heuristic scoring for larger puzzles.

## Improvements in v32
- Reduced grid slice() calls by reusing snapshots more carefully and limiting probe depth.
- Tuned maxWork, maxProbes, and iteration limits dynamically based on puzzle size.
- Improved MRV-style scoring with additional density and complexity weighting.
- Early exit optimizations in line solver and propagation.
- Pure JavaScript, zero dependencies, high correctness and better speed on standard and medium puzzles.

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
