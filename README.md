# Nonogram Solver (Improved v23)

Optimized constraint-propagation nonogram solver with memoized placement exploration, dirty-queue propagation, 1-ply probing/shaving, refined MRV heuristics, and adaptive work limits.

## Improvements in v23
- Added lightweight 1-ply probing to force additional cells via contradiction detection before deep DFS.
- Refined guessing heuristics: stronger MRV weighting, increased edge preference, better density/complexity balance.
- Adaptive maxWork and iteration limits based on grid size for better speed/reliability trade-off.
- Minor line-solver optimizations (early pruning, tighter bounds).
- Improved best-solution tracking and cascading probes.
- Maintains pure JavaScript, zero dependencies, high correctness.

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
