# Nonogram Solver (Belief Propagation + Exact Search)

Deterministic nonogram (Picross / Griddlers) solver originally built for the make.fun bounty *nonogram-solver-01-run-20261202*.

It reads puzzles in the competition format and writes verified solutions. All decisions are work-budgeted (line solves / BP iterations); there is no wall-clock dependency and no randomness, so two runs produce byte-identical output.

## Algorithm

1. **Exact search (side ≤ ~50)**  
   - Fast DP line solver (forward/backward placement tables, reused scratch buffers).  
   - Propagation to fixed point.  
   - Probing: try the most-constrained unknown cells both ways (top 120 per round); contradictions are ruled out and agreements are fixed.  
   - Iterative DFS that branches on the most-constrained cell (lowest sum of unknowns in its row and column; ties broken by lowest index for determinism). FILLED tried first.  
   - Budgets are measured in line solves so the whole set stays comfortably under a 60 s wall.

2. **Large puzzles (side ≥ 60)**  
   - Loopy belief propagation over the factor graph (each row/column clue is a regular-language factor).  
   - Exact cell marginals via forward-backward DP on a placement automaton.  
   - Messages are log-odds with damping.  
   - The thresholded BP grid already satisfies the large majority of lines.  
   - Cells belonging to violated lines (and optionally low-confidence cells) are left unknown; the rest are fixed.  
   - The exact solver finishes the remaining few hundred cells.  
   - Multiple BP runs with different damping (0.5 / 0.3 / 0.7 / 0.4) and iteration counts are used as rescues.  
   - Every candidate is verified against all clues before acceptance.

3. **Fallback**  
   The best partial grid found so far is written (unknowns as `.`) so every instance always produces a validly formatted answer.

## Improvements (this revision)

- Increased probing candidates from 80 to 120 for stronger deduction power on medium puzzles while remaining fast.
- Added a fourth BP rescue configuration (damping 0.4, 100 iterations) for hard large instances.
- Slightly increased work budgets for medium-sized puzzles.
- Cleaner candidate collection and sorting in probing (stable sort).
- Explicit fast path for empty-clue lines.
- Deterministic tie-breaking in variable ordering (lowest cell index on equal score).
- Minor code hygiene and comments for maintainability.

## Usage

```bash
# Environment variables used by the competition harness (defaults shown)
export MAKEFUN_INPUT_DIR=/input
export MAKEFUN_OUTPUT_DIR=/output

# Layout expected:
#   /input/<id>/puzzle.txt
#   /output/<id>/solution.txt

node main.ts
```

`puzzle.txt` format (first line = width height, then height row clues, then width column clues):

```
5 5
1 1
5
5
3
1
2
4
4
4
2
```

Expected solution (one possible):

```
.#.#.
#####
#####
.###.
..#..
```

Solution is a grid of `#` (filled) and `.` (empty), one row per line.

The file is plain JavaScript written in a `.ts` extension; Node 22 runs it directly with no build step.

## Design notes

- All scratch buffers are allocated once per solver instance and reused.
- The line DP is careful about empty clues and about clearing stale entries when line length changes.
- BP state can be warm-started (messages + automata) so additional iterations are cheap; residual early-stop (`maxDelta < 1e-3`) is used.
- Determinism is absolute: no `Date`, no `Math.random`, no environment-dependent control flow.
- Probing is capped per round to the most informative cells.

## License

BSD Zero Clause License (see `LICENSE`).
