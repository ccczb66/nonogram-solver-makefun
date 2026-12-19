# Nonogram Solver (Improved v9)

Optimized constraint-propagation nonogram solver with single-pass memoized placement exploration for cell-forcing + dirty-queue propagation + DFS backtracking.

## Improvements in v9
- **Faster line solver**: Explores all valid block placements in one memoized DFS pass and intersects possibilities (can be filled / can be empty) instead of testing each unknown cell separately. Significantly reduces redundant work.
- Correct forcing of cells that must be filled or empty across all solutions.
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving performance on partial deductions.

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
