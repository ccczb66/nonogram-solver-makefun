# Nonogram Solver (Improved v7)

Fixed and optimized placement-enumeration line solver (correct canFill/canEmpty collection) + dirty-queue constraint propagation + limited DFS backtracking.

## Improvements in v7
- **Critical fix**: Removed broken memoization in line solver that failed to fully populate canFill/canEmpty across all valid paths (side-effect bug). Now correctly computes the intersection of all possible placements.
- Dirty-queue propagation instead of full multi-pass sweeps for better efficiency on sparse updates.
- Slightly improved guessing heuristic with stable tie-breaking.
- Prefer trying filled cells first in branching.
- Still pure JavaScript, zero dependencies, runs with plain node.
- Adjusted work budget for practicality while keeping high success rate.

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
