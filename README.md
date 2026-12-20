# Nonogram Solver (Improved v21)

Optimized constraint-propagation nonogram solver with memoized placement exploration, queue-based dirty propagation, reusable buffers, and refined guessing heuristics.

## Improvements in v21
- Increased maxWork to 100M for better reliability on harder puzzles.
- Tuned MRV scoring with stronger edge preference and complexity awareness.
- Adjusted density threshold and early return in heuristics for faster guessing.
- Added basic feasibility checks and bounds in line solver.
- Maintains high correctness while improving reliability.
- Pure JavaScript, zero dependencies, runs with plain node.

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
