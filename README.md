# Nonogram Solver (Optimized Constraint Propagation + Backtracking with MRV + Line Caching) v1.25

A dependency-free JavaScript Nonogram (Picross) solver built for the make.fun "Build the best nonogram solver" bounty.

## Features
- Line-solving constraint propagation with refined **left/right placement bounds** for early pruning and forced-cell detection
- **Line possibility caching** with compact keys and size limit + partial eviction
- **Corrected line placement recursion**: mandatory gap only between consecutive clues (not after the last clue) — fixes incorrect acceptance of invalid lines
- **Improved MRV heuristic** based on sum of remaining unknown cells in row and column, with early exit on highly constrained cells
- Backtracking search with full propagation at each step (tries filled first)
- **Efficient change-stack undo** — no full grid copies during search
- Handles empty clues (`0`), full lines, sparse and dense patterns
- Fully deterministic: no randomness, no wall-clock dependency in solving logic
- Optional maxWork and maxCache limits for safety on hard puzzles
- Safety limits on line possibility enumeration to prevent combinatorial explosion

## Usage

```js
const { NonogramSolver, readPuzzle, verify, gridText } = require("./main.js");

const input = `5 5
1
3
5
3
1
1
3
5
3
1
`;
const puzzle = readPuzzle(input);
const solver = new NonogramSolver(puzzle);
const grid = solver.solve(); // array of arrays of booleans, or null
console.log(gridText(puzzle, grid));
console.log(verify(puzzle, grid)); // true
console.log("Work units:", solver.work);
```

## Input format
```
rows cols
row1_clues (space-separated, or 0 for empty)
...
rowN_clues
col1_clues
...
colM_clues
```

## Run tests
```bash
node test.js
```

## Optimizations & Fixes (v1.25)
- **Critical bugfix**: In placement recursion, the inter-clue gap (`+1`) was always applied, even after the last clue. This skipped checking some known cells and allowed invalid configurations (e.g., adjacent runs larger than a clue). Now correctly applies gap only between clues.
- All test cases now pass (previously several failed, including the basic diamond).
- Retained performance improvements from v1.24 (faster keys, higher guards, enum safety).

## License
BSD Zero Clause (see LICENSE)
