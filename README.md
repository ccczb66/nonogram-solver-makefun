# Nonogram Solver (Improved v35)

Optimized hybrid constraint-propagation nonogram solver with fast push-based line solving + full DP fallback (with visited-set marking for efficiency), tighter probing, reduced work budgets, and refined heuristics for better speed on medium puzzles.

## Improvements in v35
- Fixed early return on inconsistency detected by the fast push-based line solver (previously ignored and fell through to DP).
- Added visited set in the DP marking phase to avoid redundant exploration of the same (position, clue-index) states, improving speed on lines with many valid placements.
- Minor loop optimizations and slightly adjusted scoring/work limits/probe counts for better balance of speed and completeness.
- Pure JavaScript, zero dependencies, high correctness and improved speed.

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
