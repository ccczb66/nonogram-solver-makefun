# Nonogram Solver (Improved v27)

Optimized constraint-propagation nonogram solver with fixed memoized line solver, selective probing with state snapshots, refined MRV heuristics, and higher adaptive work limits.

## Improvements in v27
- More selective probing: limited to fewer unknowns and caps forced cells per probe call for better performance on medium-hard puzzles.
- Increased work limits and iteration caps for reliability.
- Slightly tuned MRV/density/complexity/edge heuristics.
- Continues pure JavaScript, zero dependencies, high correctness and speed on standard puzzles.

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
