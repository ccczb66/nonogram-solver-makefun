# Nonogram Solver (Improved v28)

Optimized constraint-propagation nonogram solver with fixed memoized line solver (iterative collection), iterative selective probing with state snapshots, refined MRV heuristics, and higher adaptive work limits. Fixed stack overflow issues from recursive probing.

## Improvements in v28
- Fixed Maximum call stack size exceeded by making probing iterative and collection in line solver stack-based.
- Increased work limits and iteration caps for reliability on harder puzzles.
- Slightly tuned MRV/density/complexity/edge heuristics and guessing order.
- Added depth limit in DFS for safety.
- Continues pure JavaScript, zero dependencies, high correctness and speed on standard puzzles.
- Better input validation (size limits).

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
