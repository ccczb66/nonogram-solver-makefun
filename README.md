# Nonogram Solver (Improved v15)

Optimized constraint-propagation nonogram solver with memoized placement exploration, dirty-queue propagation, reusable buffers, and refined guessing heuristics.

## Improvements in v15
- Tighter work bound (20M) for more reliable early termination on hard instances.
- Refined MRV scoring: stronger weighting on total unknowns and minimum unknowns per line, adjusted density influence.
- Slightly adjusted density threshold for value ordering (0.4) to improve pruning.
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving reliability and speed on medium-to-hard puzzles.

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
