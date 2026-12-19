# Nonogram Solver (Improved v10)

Optimized constraint-propagation nonogram solver with memoized placement exploration, dirty-queue propagation, and improved guessing heuristics.

## Improvements in v10
- Better guessing heuristic: prefers cells in more constrained lines (fewer unknowns).
- Explicit handling for empty clue lines (all empty).
- Tuned work limit for better balance of completeness and speed.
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
