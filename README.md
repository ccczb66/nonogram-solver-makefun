# Nonogram Solver (Improved v2)

Exact DP line solver + constraint propagation + limited DFS backtracking nonogram solver.

## Key Improvements in this version
- Higher work budget (5M operations)
- Tracks and returns the best partial solution (most filled cells) if full solve times out
- Cleaner input parsing with better error handling
- Minor DP optimizations and code cleanup
- Always outputs pure #/. grid (unknowns treated as .)
- Deterministic most-constrained-cell heuristic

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
(Use 0 or empty for empty line)

Output: grid with # for filled, . for empty.

Built for https://make.fun/bounty/nonogram-solver-01-run-20261202
