# Nonogram Solver (Improved v24)

Optimized constraint-propagation nonogram solver with fixed memoized line solver (correct possibility union via two-pass existence+collection), dirty-queue propagation, 1-ply probing/shaving, refined MRV heuristics, and adaptive work limits.

## Improvements in v24
- **Critical fix**: Corrected line solver to properly union all possible placements (memoization only for existence check; separate collection pass). Previously, cache hits skipped marking canF/canE, leading to incorrect deductions and failed puzzles (e.g. heart-ish).
- Enhanced 1-ply probing with better cell ordering.
- Tuned MRV/density/complexity/edge heuristics and work limits.
- Higher iteration limits and more robust best-solution tracking.
- Maintains pure JavaScript, zero dependencies, high correctness and speed.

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
