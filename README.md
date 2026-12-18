# Nonogram Solver (Improved)

Exact DP line solver + constraint propagation + limited DFS backtracking nonogram solver for the make.fun bounty.

## Improvements made
- Exact dynamic programming line solver for efficient forced-cell detection.
- Full constraint propagation over rows and columns.
- Limited DFS backtracking with increased work budget (2M operations).
- Smarter guessing: selects the most constrained unknown cell (lowest unknowns in its row + column).
- Clue consistency check (total filled cells must match between rows and columns).
- Deterministic behavior, always produces valid output format (falls back to empty grid if unsolved).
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
