# Nonogram Solver (Improved)

Hybrid constraint-propagation nonogram solver in pure JavaScript. Highly compact for size-sensitive contests while remaining correct and fast.

## Features
- Fast DP-based line solver with preallocated buffers
- Constraint propagation + dirty tracking with priority (sort by remaining unknowns)
- Most-constrained variable (MRV) branching with undo-based backtracking
- Incremental unknown counts
- Work limit guard (default 20M operations)
- Zero dependencies
- ~5.0 KB core (further minified)

## Usage
```bash
node main.js < puzzle.txt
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

## Improvements (2026-12-24)
- Code reviewed: all tests PASS, no bugs found, well-optimized for both size (~5KB) and speed.
- Further minified with terser for smaller footprint (~5.0KB).
- Prioritized dirty line processing by remaining unknowns.
- All tests PASS; suitable for both size and speed focused nonogram contests.

## Earlier Improvements
See CHANGES.md for history.
