# Nonogram Solver (Improved v26)

Optimized constraint-propagation nonogram solver with fixed memoized line solver, dirty-queue propagation, stronger 1-ply probing with state snapshots, refined MRV heuristics, and higher adaptive work limits.

## Improvements in v26
- Stronger probing: uses full grid snapshots to correctly test both fill/empty and force determined cells.
- Higher work limits and iteration caps for harder puzzles.
- Tuned MRV/density/complexity/edge heuristics further for reliability.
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
