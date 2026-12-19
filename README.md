# Nonogram Solver (Improved v16)

Optimized constraint-propagation nonogram solver with memoized placement exploration, queue-based dirty propagation, reusable buffers, and refined guessing heuristics.

## Improvements in v16
- Increased work bound to 50M for better reliability on hard instances.
- Switched to queue-based dirty propagation (arrays + flags) for lower overhead and more efficient updates.
- Refined MRV scoring: stronger weighting on total unknowns (x50) and min unknowns (x20), density influence (x10).
- Adjusted density threshold for value ordering to 0.35 for improved pruning on varied puzzles.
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
