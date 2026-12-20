# Nonogram Solver (Improved v20)

Optimized constraint-propagation nonogram solver with memoized placement exploration, queue-based dirty propagation, reusable buffers, and refined guessing heuristics.

## Improvements in v20
- Tuned MRV scoring with line complexity bonus (unknowns * 35 + minU * 12 - dens * 25 - edge 10 - complexity * 3).
- Adjusted density threshold to 0.35 for better guess ordering.
- Added iteration limit in propagate for safety.
- Balanced maxWork to 50M for better speed/reliability tradeoff.
- Stronger edge preference and complexity awareness in heuristics.
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving reliability and speed on medium-hard puzzles.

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
