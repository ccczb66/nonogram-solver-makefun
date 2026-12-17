# Nonogram Solver for make.fun

Belief-propagation style line solver with backtracking for nonogram (picross) puzzles.

Built for make.fun's "Build the best nonogram solver" bounty.

## Features
- Line possibility generation and intersection-based propagation
- Backtracking search when pure propagation is insufficient
- Batch mode via `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`
- Dependency-free Node.js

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
Grid of `#` (filled) and `.` (empty), one row per line.
