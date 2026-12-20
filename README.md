# Nonogram Solver (Improved v25)

Optimized constraint-propagation nonogram solver with fixed memoized line solver, dirty-queue propagation, 1-ply probing, refined MRV heuristics, and adaptive work limits.

## Improvements in v25
- Prefer fully verified solutions when updating the best grid.
- Tuned MRV/density/complexity/edge heuristics and lower work limits for better reliability.
- Limited probing to smaller unknown sets to avoid excessive recursion.
- Maintains pure JavaScript, zero dependencies, high correctness and speed on standard puzzles.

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
