# Nonogram Solver (Improved v8)

Optimized constraint-propagation nonogram solver with memoized placement checks and cell-forcing line solver + dirty-queue propagation + DFS backtracking.

## Improvements in v8
- **Better line solver**: Uses memoized recursive placement for possibility checks, then forces cells by testing both F and E possibilities (correct and efficient intersection of solutions).
- Increased work budget for harder puzzles.
- Still pure JavaScript, zero dependencies, runs with plain node.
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
