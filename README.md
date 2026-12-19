# Nonogram Solver (Improved v14)

Optimized constraint-propagation nonogram solver with memoized placement exploration, dirty-queue propagation, reusable buffers, and improved guessing heuristics.

## Improvements in v14
- Refined MRV scoring that incorporates density for better guess ordering.
- Adjusted maxWork and early-exit thresholds for better performance on medium puzzles.
- Slightly tighter value ordering based on density.
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving reliability and speed on complex instances.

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
