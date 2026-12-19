# Nonogram Solver (Improved v18)

Optimized constraint-propagation nonogram solver with memoized placement exploration, queue-based dirty propagation, reusable buffers, and refined guessing heuristics.

## Improvements in v18
- Higher maxWork (80M) for better reliability on medium-hard puzzles.
- Stronger MRV scoring (unknowns * 50 + minU * 20 - density * 15, plus edge bonus).
- Lower density threshold (0.35) for guess ordering.
- Reduced work counting overhead in propagation.
- Added timing in tests.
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
