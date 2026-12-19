# Nonogram Solver (Improved v11)

Optimized constraint-propagation nonogram solver with memoized placement exploration, dirty-queue propagation, reusable buffers, and improved guessing heuristics.

## Improvements in v11
- Reusable buffers for line solving to reduce allocations and improve speed.
- Higher work limit (100M) for harder puzzles.
- Precomputed unknown counts in guessing heuristic for faster MRV selection.
- Prefers most constrained cells (fewest unknowns in row+col).
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving search efficiency.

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
