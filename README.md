# Nonogram Solver for make.fun

Advanced nonogram (picross) solver: exact DP line solving + probing + DFS for medium puzzles; belief-propagation with multi-rescue ladder for large ones.

Built for make.fun's "Build the best nonogram solver" bounty.

## Features
- Exact DP line solver with reused buffers and empty-clue fast path
- Probing (top-500 most-constrained) + iterative DFS with work budgets
- Belief propagation (automaton forward-backward) with proper damping and multi-rescue parameter ladder for large puzzles
- Complete row/column bad-line detection
- Deterministic, integer-based, no randomness, no wall-clock dependency
- Batch mode via `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`
- Dependency-free Node.js (plain JS in .ts)
- Robust fallback that always produces valid format

## Usage
```bash
# Single puzzle
node main.ts puzzle.txt

# Batch (make.fun style)
MAKEFUN_INPUT_DIR=./inputs MAKEFUN_OUTPUT_DIR=./outputs node main.ts
```

## Input format
```
W H
row1_clues
...
rowH_clues
col1_clues
...
colW_clues
```
`0` means empty clue list.

## Output
Grid of `#` (filled) and `.` (empty), one row per line. Always valid format; falls back to partial/empty if unsolved within budget.

## Improvements
- Fixed BP damping application
- Completed badLines for both rows and columns
- Cleaner tryFinish and higher robustness
- Increased probing candidates and adjusted budgets
- Better error handling in main loop
