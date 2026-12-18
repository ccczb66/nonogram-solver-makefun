# Nonogram Solver (Improved v3)

Exact dynamic programming line solver + constraint propagation + limited DFS backtracking.

## Improvements in v3
- Pure JavaScript (runs with plain `node`, no TypeScript runtime needed)
- Higher work budget (10M) with better accounting
- Reduced allocations via buffer reuse
- Improved most-constrained heuristic with early exit
- Cleaner parsing and error handling
- Simple test suite
- Always outputs pure #/. grid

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
