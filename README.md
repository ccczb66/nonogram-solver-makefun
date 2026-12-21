# Nonogram Solver (Improved v31)

Optimized constraint-propagation nonogram solver. Restored from accidental placeholder overwrite, with fixed DFS backtracking (proper grid snapshot/restore), iterative selective probing, refined MRV/density/complexity heuristics, and reliable performance.

## Improvements in v31
- Restored full working solver code (previous HEAD was broken placeholders).
- Proper grid snapshots in DFS to avoid corruption on failed branches.
- Iterative line collection and probing to prevent stack issues.
- Tuned work limits, probe budgets, and heuristic scoring for better speed/reliability balance.
- Added an extra complex test case.
- Pure JavaScript, zero dependencies, high correctness on standard puzzles.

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
