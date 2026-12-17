# Nonogram Solver (Belief Propagation + Exact Search)

Deterministic nonogram (Picross / Griddlers) solver for the make.fun bounty.

It reads puzzles in the competition format and writes verified solutions. All decisions are work-budgeted (line solves / BP iterations); there is no wall-clock dependency and no randomness, so two runs produce byte-identical output.

## Algorithm

1. **Exact search (side ≤ ~50)**  
   - Fast DP line solver (forward/backward placement tables, reused scratch buffers) with empty-clue fast path.  
   - Propagation to fixed point.  
   - Probing: try the most-constrained unknown cells both ways (top 600 per round); contradictions are ruled out and agreements are fixed.  
   - Iterative DFS that branches on the most-constrained cell (lowest sum of unknowns in its row and column; ties broken by lowest index for determinism). FILLED tried first.  
   - Budgets measured in line solves.

2. **Large puzzles (side ≥ 60)**  
   - Loopy belief propagation over the factor graph (each row/column clue is a regular-language factor).  
   - Exact cell marginals via forward-backward DP on a placement automaton.  
   - Messages are log-odds with damping.  
   - The thresholded BP grid already satisfies the large majority of lines.  
   - Cells belonging to violated lines (and optionally low-confidence cells) are left unknown; the rest are fixed.  
   - The exact solver finishes the remaining cells.  
   - Multiple BP rescue runs with different damping (0.15–0.7) and iteration counts.  
   - Every candidate is verified against all clues before acceptance.

3. **Fallback**  
   The best partial grid found so far is written (unknowns as `.`) so every instance always produces a validly formatted answer.

## Improvements (this revision)

- Restored complete, non-truncated implementation.
- Efficient probing limited to top-600 most-constrained cells (increased from 400 for stronger deduction).
- Empty-clue fast path.
- Extended multi-rescue BP ladder with varied parameters and higher finish budgets.
- Null-safety around BP results.
- **Numerical stability**: Alpha messages in belief propagation are now normalized after every cell step to prevent floating-point overflow on longer lines. BP_CLAMP raised to 40.
- Increased work budgets for medium-sized puzzles (≤50) to allow deeper search.

## Usage

```bash
# Environment variables used by the competition harness (defaults shown)
export MAKEFUN_INPUT_DIR=/input
export MAKEFUN_OUTPUT_DIR=/output

# Layout expected:
#   /input/<id>/puzzle.txt
#   /output/<id>/solution.txt

node main.ts  # or copy to main.js if Node rejects .ts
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

The file is plain JavaScript written in a `.ts` extension; Node runs it directly with no build step.

## Design notes

- All scratch buffers are allocated once per solver instance and reused.
- The line DP is careful about empty clues and about clearing stale entries when line length changes.
- BP state can be warm-started; residual early-stop (`maxDelta < 1e-3`) is used.
- Determinism is absolute: no `Date`, no `Math.random`, no environment-dependent control flow.
- Probing is capped per round to the most informative cells.

## License

BSD Zero Clause License (see `LICENSE`).


## Local testing

The included `test.js` copies `main.ts` to `main.js` and runs two sample puzzles. Both should PASS.
