# Nonogram Solver (Improved v19)

Optimized constraint-propagation nonogram solver with memoized placement exploration, queue-based dirty propagation, reusable buffers, and refined guessing heuristics.

## Improvements in v19
- Increased maxWork to 100M for better reliability on hard puzzles.
- Tuned MRV scoring (unknowns * 40 + minU * 15 - density * 20 - edge bonus 8).
- Adjusted density threshold to 0.4 for better guess ordering.
- Stronger edge preference in heuristics.
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving reliability and speed.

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
