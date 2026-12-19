# Nonogram Solver (Improved v12)

Optimized constraint-propagation nonogram solver with memoized placement exploration, dirty-queue propagation, reusable buffers, and improved guessing heuristics.

## Improvements in v12
- Faster line solver using typed Int8Array memo instead of Map.
- Precomputed minimum remaining lengths for placement bounds.
- Density-based value ordering: prefer filled cells in denser lines.
- Slightly tighter work limit for practical runs while keeping high success rate.
- Better MRV scoring with early exit on highly constrained cells.
- Pure JavaScript, zero dependencies, runs with plain node.
- Maintains high correctness while improving search efficiency and speed.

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
