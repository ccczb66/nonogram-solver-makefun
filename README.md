# Nonogram Solver (Improved v13)

Optimized constraint-propagation nonogram solver with memoized placement exploration, dirty-queue propagation, reusable buffers, and improved guessing heuristics.

## Improvements in v13
- Increased maxWork limit to 100M for better success on harder puzzles.
- Refined MRV scoring with tighter early-exit conditions.
- Improved density-based value ordering.
- Cleaner and slightly more efficient buffer handling in propagation loop.
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving reliability on complex instances.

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
