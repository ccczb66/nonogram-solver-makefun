# Nonogram Solver (Improved)

Complete belief-propagation / DP + propagation + DFS nonogram solver for the make.fun bounty.

## Improvements made
- Completed the previously incomplete `main.ts` (was cut off after LineSolver).
- Full constraint propagation using exact DP line solving for rows and columns.
- Limited DFS backtracking with work budget to avoid timeouts.
- Deterministic, always produces valid output format.
- Better null-safety and verification.

## Usage
```bash
node main.ts < puzzle.txt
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
(0 for empty line)

Output: grid with # for filled, . for empty.

Built for https://make.fun/bounty/nonogram-solver-01-run-20261202
