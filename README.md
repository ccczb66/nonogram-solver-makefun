# Nonogram Solver (Improved v6)

Memoized dynamic programming line solver + constraint propagation + limited DFS backtracking.

## Improvements in v6
- Typed array memoization (Int8Array) instead of Map for faster line solving
- Precomputed remaining minimum space for early pruning in placement
- Better guessing heuristic using product of unknown cells in row and column
- Increased work budget and propagation passes for harder puzzles
- Cleaner and more efficient propagation with Uint8Array
- Still pure JavaScript, runs with plain node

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
