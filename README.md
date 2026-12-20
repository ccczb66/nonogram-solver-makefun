# Nonogram Solver (Improved v22)

Optimized constraint-propagation nonogram solver with memoized placement exploration, queue-based dirty propagation, reusable buffers, and refined guessing heuristics.

## Improvements in v22
- Tuned MRV scoring with adjusted edge preference, density, and complexity weights for better branching.
- Balanced maxWork limit (80M) for improved speed on medium puzzles while maintaining reliability.
- Refined density threshold for guess ordering.
- Slightly tighter iteration limits in propagation for efficiency.
- Added additional test case (cross).
- Maintains high correctness; pure JavaScript, zero dependencies.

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
