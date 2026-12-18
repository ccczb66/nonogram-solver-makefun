# Nonogram Solver (Improved v3.1)

Exact recursive line solver + constraint propagation + limited DFS backtracking.

## Key Improvements
- Pure JavaScript (runs with plain `node`, no TypeScript needed)
- Fixed line solver correctness (recursive placement enumeration + intersection)
- Higher work budget with better accounting
- Improved most-constrained heuristic
- Cleaner parsing and error handling
- Simple test suite included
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
