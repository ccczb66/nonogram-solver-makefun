// Nonogram solver for make.fun bounty nonogram-solver-01-run-20261202.
// Own implementation — see README.md for the full algorithm description.
// Plain JavaScript in a .ts file: Node 22 runs it as-is (no build step).
//
// Strategy per puzzle:
//   1. Exact search (small/medium, and a token attempt on big puzzles):
//      DP line solver (forward/backward placement tables, reused scratch
//      buffers) to a fixed point, plus probing (try every unknown cell both
//      ways; a value that contradicts is ruled out, cells both trials agree
//      on are set), plus iterative DFS branching on the first unknown cell
//      of the most-constrained line. FILLED tried first.
//   2. Big puzzles (60+ side): belief propagation + partial-fix + exact
//      search. Loopy BP over the factor graph (each row/col clue is a
//      regular-language factor; exact cell marginals by forward-backward DP
//      over a placement automaton; messages are log-odds, damping 0.5)
//      gives a thresholded grid that already satisfies ~85% of the lines.
//      The cells of the violated lines (plus, on retry, the low-confidence
//      cells |belief| < 4) are left unknown, the rest are fixed to the BP
//      grid, and the exact search (same solver as step 1) finishes the
//      remaining few hundred cells — it only needs a few hundred line
//      solves, because propagation is strong once most cells are fixed.
//      A second BP run with damping 0.3 is tried as a last resort (its
//      fixed point differs in ~140 cells, so a different wrong fixed cell
//      is exposed). Every candidate solution is verified against all clues
//      before it is used.
//   3. Otherwise write the best grid found (the BP threshold grid for big
//      puzzles, the root-probed partial grid otherwise), unknowns as '.':
//      a validly formatted answer (0 points for that puzzle, but the run
//      keeps going and every instance stays answered).
//
// Determinism: no wall clock, no Math.random, no environment-dependent
// branching anywhere. All budgets count work (line solves for exact search,
// BP iterations for BP), never time, so two executions write byte-identical
// outputs.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const U = 0, F = 1, E = 2;

// ---------- puzzle parsing / verification ----------
function readPuzzle(text) {
  const lines = text.trim().split('\n');
  const [width, height] = lines[0].split(' ').map(Number);
  const clue = (l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number));
  return {
    width, height,
    rows: lines.slice(1, 1 + height).map(clue),
    cols: lines.slice(1 + height, 1 + height + width).map(clue),
  };
}

function verify(p, grid) {
  const { width: W, height: H } = p;
  const clueOf = (cells) => {
    const out = []; let run = 0;
    for (const c of cells) { if (c === F) run++; else if (run) { out.push(run); run = 0; } }
    if (run) out.push(run);
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let y = 0; y < H; y++) if (!same(clueOf(grid.subarray(y * W, (y + 1) * W)), p.rows[y])) return false;
  for (let x = 0; x < W; x++) {
    const col = [];
    for (let y = 0; y < H; y++) col.push(grid[y * W + x]);
    if (!same(clueOf(col), p.cols[x])) return false;
  }
  return true;
}

function gridText(p, grid) {
  const out = [];
  for (let y = 0; y < p.height; y++) {
    let row = '';
    for (let x = 0; x < p.width; x++) row += grid[y * p.width + x] === F ? '#' : '.';
    out.push(row);
  }
  return out.join('\n') + '\n';
}

// ---------- DP line solver (reused scratch buffers) ----------
class LineSolver {
  constructor(maxL, maxK) {
    this.maxL = maxL;
    const W1 = maxL + 1, W2 = maxL + 2;
    this.fwd = new Uint8Array((maxK + 1) * W1);
    this.bwd = new Uint8Array((maxK + 1) * W2);
    this.prefF = new Int32Array(maxL + 1);
    this.prefE = new Int32Array(maxL + 1);
    this.fillDiff = new Int32Array(maxL + 1);
    this.canEmpty = new Uint8Array(maxL);
  }
  // line[0..L) in {U,F,E}, clue array. Writes deduced cells into out[0..L).
  // Returns false on contradiction.
  solve(line, L, clue, out) {
    const k = clue.length;
    const { fwd, bwd, prefF, prefE, fillDiff, canEmpty } = this;
    const W1 = this.maxL + 1, W2 = this.maxL + 2;
    for (let i = 0; i < L; i++) { prefF[i + 1] = prefF[i] + (line[i] === F ? 1 : 0); prefE[i + 1] = prefE[i] + (line[i] === E ? 1 : 0); }
    const noF = (a, b) => prefF[b] - prefF[a] === 0;
    const noE = (a, b) => prefE[b] - prefE[a] === 0;
    // fwd[j][i]: first j blocks fit in cells [0, i).
    for (let i = 0; i <= L; i++) fwd[i] = noF(0, i) ? 1 : 0;
    for (let j = 1; j <= k; j++) {
      const len = clue[j - 1], base = j * W1, prev = (j - 1) * W1;
      for (let i = 1; i <= L; i++) {
        let ok = 0;
        if (line[i - 1] !== F && fwd[base + i - 1]) ok = 1;
        else {
          const s = i - len;
          if (s >= 0 && noE(s, i)) {
            if (j === 1) { if (fwd[s]) ok = 1; }
            else if (s >= 1 && line[s - 1] !== F && fwd[prev + s - 1]) ok = 1;
          }
        }
        fwd[base + i] = ok;
      }
    }
    if (!fwd[k * W1 + L]) return false;
    // bwd[j][i]: blocks j..k-1 fit in cells [i, L).
    for (let i = 0; i <= L; i++) bwd[k * W2 + i] = noF(i, L) ? 1 : 0;
    // bwd[j][L] (j<k) is never written by the loop below but IS read (the
    // cell-empty step at i=L-1); stale 1s from a longer previous line would
    // leak in. No blocks fit in an empty suffix, so it is always 0.
    for (let j = 0; j < k; j++) bwd[j * W2 + L] = 0;
    for (let j = k - 1; j >= 0; j--) {
      const len = clue[j], base = j * W2, next = (j + 1) * W2;
      for (let i = L - 1; i >= 0; i--) {
        let ok = 0;
        if (line[i] !== F && bwd[base + i + 1]) ok = 1;
        else {
          const e = i + len;
          if (e <= L && noE(i, e)) {
            if (j === k - 1) { if (bwd[k * W2 + e]) ok = 1; }
            else if (e < L && line[e] !== F && bwd[next + e + 1]) ok = 1;
          }
        }
        bwd[base + i] = ok;
      }
    }
    for (let c = 0; c < L; c++) canEmpty[c] = 0;
    for (let c = 0; c < L; c++) {
      if (line[c] === F) continue;
      for (let j = 0; j <= k; j++) if (fwd[j * W1 + c] && bwd[j * W2 + c + 1]) { canEmpty[c] = 1; break; }
    }
    for (let i = 0; i <= L; i++) fillDiff[i] = 0;
    for (let j = 0; j < k; j++) {
      const len = clue[j];
      for (let s = 0; s + len <= L; s++) {
        if (!noE(s, s + len)) continue;
        const left = j === 0 ? fwd[s] === 1 : (s >= 1 && line[s - 1] !== F && fwd[j * W1 + s - 1] === 1);
        if (!left) continue;
        const e = s + len;
        const right = j === k - 1 ? bwd[k * W2 + e] === 1 : (e < L && line[e] !== F && bwd[(j + 1) * W2 + e + 1] === 1);
        if (!right) continue;
        fillDiff[s]++; fillDiff[e]--;
      }
    }
    let run = 0;
    for (let c = 0; c < L; c++) {
      run += fillDiff[c];
      const canF = run > 0, canE = canEmpty[c] === 1;
      if (!canF && !canE) return false;
      out[c] = canF && canE ? U : canF ? F : E;
    }
    return true;
  }
}

// ---------- exact solver: propagation + probing + DFS ----------
class Solver {
  constructor(p) {
    this.p = p;
    const { width: W, height: H } = p;
    let maxK = 0;
    for (const c of [...p.rows, ...p.cols]) maxK = Math.max(maxK, c.length);
    this.ls = new LineSolver(Math.max(W, H), maxK);
    this.lineBuf = new Int8Array(Math.max(W, H));
    this.lineOut = new Int8Array(Math.max(W, H));
    this.rowDirty = new Uint8Array(H);
    this.colDirty = new Uint8Array(W);
    this.changed = new Int32Array(W * H);
    this.nChanged = 0;
    this.nodes = 0;
    this.lineSolves = 0;
    this.fallbackGrid = null;
  }
  lineMatches(line, L, clue) {
    let run = 0, j = 0;
    for (let i = 0; i < L; i++) {
      if (line[i] === F) run++;
      else if (run) { if (j >= clue.length || clue[j] !== run) return false; j++; run = 0; }
    }
    if (run) { if (j >= clue.length || clue[j] !== run) return false; j++; }
    return j === clue.length;
  }
  // Propagate grid in place. seed: null = all lines dirty (root); or a cell
  // index whose row+col are dirty (branch child). Returns status string.
  // Records the cells it changed in this.changed[0..nChanged).
  propagate(grid, seed) {
    const { p, ls } = this;
    const { width: W, height: H } = p;
    const { rowDirty, colDirty, lineBuf, lineOut } = this;
    rowDirty.fill(0); colDirty.fill(0);
    this.nChanged = 0;
    if (seed === null) { rowDirty.fill(1); colDirty.fill(1); }
    else { rowDirty[(seed / W) | 0] = 1; colDirty[seed % W] = 1; }
    for (;;) {
      let changed = false;
      for (let y = 0; y < H; y++) {
        if (!rowDirty[y]) continue;
        rowDirty[y] = 0;
        let unk = 0;
        for (let x = 0; x < W; x++) { lineBuf[x] = grid[y * W + x]; if (lineBuf[x] === U) unk++; }
        if (unk === 0) { if (!this.lineMatches(lineBuf, W, p.rows[y])) return 'contradiction'; continue; }
        this.lineSolves++;
        if (!ls.solve(lineBuf, W, p.rows[y], lineOut)) return 'contradiction';
        for (let x = 0; x < W; x++) if (lineOut[x] !== lineBuf[x]) { grid[y * W + x] = lineOut[x]; this.changed[this.nChanged++] = y * W + x; colDirty[x] = 1; changed = true; }
      }
      for (let x = 0; x < W; x++) {
        if (!colDirty[x]) continue;
        colDirty[x] = 0;
        let unk = 0;
        for (let y = 0; y < H; y++) { lineBuf[y] = grid[y * W + x]; if (lineBuf[y] === U) unk++; }
        if (unk === 0) { if (!this.lineMatches(lineBuf, H, p.cols[x])) return 'contradiction'; continue; }
        this.lineSolves++;
        if (!ls.solve(lineBuf, H, p.cols[x], lineOut)) return 'contradiction';
        for (let y = 0; y < H; y++) if (lineOut[y] !== lineBuf[y]) { grid[y * W + x] = lineOut[y]; this.changed[this.nChanged++] = y * W + x; rowDirty[y] = 1; changed = true; }
      }
      if (!changed) break;
    }
    for (let i = 0; i < grid.length; i++) if (grid[i] === U) return 'stuck';
    return verify(p, grid) ? 'solved' : 'contradiction';
  }
  branchCell(grid) {
    const { width: W, height: H } = this.p;
    // Prefer most-constrained line, then the cell in that line that is also in the most-constrained perpendicular line.
    const rowUnk = new Int32Array(H);
    const colUnk = new Int32Array(W);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y * W + x] === U) { rowUnk[y]++; colUnk[x]++; }
    let best = -1, bestScore = Infinity;
    for (let y = 0; y < H; y++) if (rowUnk[y] > 0) {
      for (let x = 0; x < W; x++) if (grid[y * W + x] === U) {
        const score = rowUnk[y] + colUnk[x]; // sum of unknowns in row+col
        if (score < bestScore) { bestScore = score; best = y * W + x; }
      }
    }
    return best;
  }
  // Probing: try every unknown cell both ways (most-constrained first); a value
  // that contradicts is ruled out, cells both trials agree on are set.
  // Mutates grid. workCap caps line solves spent inside this call.
  probe(grid, workCap) {
    const startWork = this.lineSolves;
    const st0 = this.propagate(grid, null);
    if (st0 !== 'stuck') return st0;
    for (let moved = true; moved;) {
      moved = false;
      // Collect unknown cells sorted by constraint (most constrained first)
      const candidates = [];
      const { width: W, height: H } = this.p;
      const rowUnk = new Int32Array(H);
      const colUnk = new Int32Array(W);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y * W + x] === U) { rowUnk[y]++; colUnk[x]++; }
      for (let cell = 0; cell < grid.length; cell++) {
        if (grid[cell] !== U) continue;
        const y = (cell / W) | 0, x = cell % W;
        candidates.push({ cell, score: rowUnk[y] + colUnk[x] });
      }
      candidates.sort((a, b) => a.score - b.score); // smaller score = more constrained
      for (const { cell } of candidates) {
        if (this.lineSolves - startWork > workCap) return 'stuck';
        const gF = grid.slice(); gF[cell] = F;
        const sF = this.propagate(gF, cell);
        const chF = this.changed.slice(0, this.nChanged);
        if (sF === 'solved') { grid.set(gF); return 'solved'; }
        const gE = grid.slice(); gE[cell] = E;
        const sE = this.propagate(gE, cell);
        const chE = this.changed.slice(0, this.nChanged);
        if (this.lineSolves - startWork > workCap) return 'stuck';
        if (sE === 'solved' && sF === 'contradiction') { grid.set(gE); return 'solved'; }
        if (sF === 'contradiction' && sE === 'contradiction') return 'contradiction';
        if (sF === 'contradiction') { grid.set(gE); moved = true; continue; }
        if (sE === 'contradiction') { grid.set(gF); moved = true; continue; }
        let changed = false;
        // Agreement only needs the cells either trial changed (both trials
        // start from the same grid, so any agreed cell is in that union).
        for (let t = 0; t < chF.length; t++) {
          const i = chF[t];
          if (grid[i] === U && gF[i] !== U && gF[i] === gE[i]) { grid[i] = gF[i]; changed = true; }
        }
        for (let t = 0; t < chE.length; t++) {
          const i = chE[t];
          if (grid[i] === U && gF[i] !== U && gF[i] === gE[i]) { grid[i] = gF[i]; changed = true; }
        }
        if (changed) {
          moved = true;
          const st = this.propagate(grid, null);
          if (st !== 'stuck') return st;
        }
      }
    }
    return 'stuck';
  }
  // Iterative DFS with probing at every node (most-constrained cells first). Budgets count line solves.
  // startGrid: optional partial grid to start from (U/F/E); defaults to all
  // unknown. Returns the solved grid, or null (fallbackGrid then holds the
  // root grid after its probe, for a validly formatted partial answer).
  solveProbing(workBudget, probeCap, startGrid) {
    const { width: W, height: H } = this.p;
    this.nodes = 0; this.lineSolves = 0; this.fallbackGrid = null;
    const stack = [{ grid: startGrid ? startGrid.slice() : new Int8Array(W * H), seed: null }];
    while (stack.length) {
      if (this.lineSolves >= workBudget) return null;
      const { grid } = stack.pop();
      this.nodes++;
      const cap = Math.min(probeCap, Math.max(0, workBudget - this.lineSolves));
      const st = this.probe(grid, cap);
      if (this.fallbackGrid === null) this.fallbackGrid = grid;
      if (st === 'contradiction') continue;
      if (st === 'solved') return grid;
      const cell = this.branchCell(grid);
      if (cell < 0) continue;
      const gE = grid.slice(); gE[cell] = E;
      const gF = grid.slice(); gF[cell] = F;
      stack.push({ grid: gE, seed: cell }, { grid: gF, seed: cell });
    }
    return null;
  }
  // DFS with plain propagation only (no probing). Much cheaper per node
  // than solveProbing; used for the BP finish where most cells are already
  // fixed and propagation alone is strong.
  solveDFS(workBudget, startGrid) {
    const { width: W, height: H } = this.p;
    this.nodes = 0; this.lineSolves = 0; this.fallbackGrid = null;
    const stack = [startGrid ? startGrid.slice() : new Int8Array(W * H)];
    while (stack.length) {
      if (this.lineSolves >= workBudget) return null;
      const grid = stack.pop();
      this.nodes++;
      const st = this.propagate(grid, null);
      if (this.fallbackGrid === null) this.fallbackGrid = grid;
      if (st === 'contradiction') continue;
      if (st === 'solved') return grid;
      const cell = this.branchCell(grid);
      if (cell < 0) continue;
      const gE = grid.slice(); gE[cell] = E;
      const gF = grid.slice(); gF[cell] = F;
      stack.push(gE, gF);
    }
    return null;
  }
}

// ---------- belief propagation (big puzzles) ----------
// Factor graph: cell variables; each row/col clue is a regular-language
// factor. A line's factor computes exact cell marginals by forward-backward
// DP over its placement automaton, given per-cell incoming log-odds from
// the other factor. Messages are log-odds; damping 0.5 helps loopy
// convergence. All iteration counts are fixed (no wall clock).
const BP_CLAMP = 30;
function bpClamp(v) { return v > BP_CLAMP ? BP_CLAMP : v < -BP_CLAMP ? -BP_CLAMP : v; }
function bpSigmoid(l) { return l >= 0 ? 1 / (1 + Math.exp(-l)) : Math.exp(l) / (1 + Math.exp(l)); }

// Placement automaton for a clue (block lengths). State (j, r): j blocks
// fully placed, current run of block j has length r (r=0: not in a run).
// Accepting: (k,0) or (k-1, len_{k-1}).
function buildAutomaton(clue) {
  const k = clue.length;
  const states = [];
  const index = new Map();
  const id = (j, r) => {
    const key = j * 1000 + r;
    if (!index.has(key)) { index.set(key, states.length); states.push([j, r]); }
    return index.get(key);
  };
  for (let j = 0; j < k; j++) for (let r = 0; r <= clue[j]; r++) id(j, r);
  id(k, 0);
  const S = states.length;
  const t0 = new Int32Array(S).fill(-1);
  const t1 = new Int32Array(S).fill(-1);
  const accept = new Uint8Array(S);
  for (let s = 0; s < S; s++) {
    const [j, r] = states[s];
    if (j === k && r === 0) accept[s] = 1;
    if (k > 0 && j === k - 1 && r === clue[k - 1]) accept[s] = 1;
    if (r === 0) t0[s] = id(j, 0);
    else if (r === clue[j]) t0[s] = id(j + 1, 0);
    if (r === 0) { if (j < k) t1[s] = id(j, 1); }
    else if (r < clue[j]) t1[s] = id(j, r + 1);
  }
  return { states, t0, t1, accept, start: id(0, 0), S, k };
}

// One line's total log-odds per cell (including each cell's own incoming
// message), given incoming log-odds `logOdds` (length L) and fixed cells
// (-1 unfixed, 0/1 fixed). Returns false on contradiction (no placement).
function lineBeliefs(auto, L, logOdds, fixed, out, scratch) {
  const { t0, t1, accept, start, S } = auto;
  const { alpha, beta } = scratch;
  const w0 = scratch.w0, w1 = scratch.w1;
  for (let i = 0; i < L; i++) {
    if (fixed[i] === 0) { w0[i] = 1; w1[i] = 0; }
    else if (fixed[i] === 1) { w0[i] = 0; w1[i] = 1; }
    else { const pr = bpSigmoid(logOdds[i]); w1[i] = pr; w0[i] = 1 - pr; }
  }
  for (let s = 0; s < S; s++) alpha[s] = 0;
  alpha[start] = 1;
  for (let i = 0; i < L; i++) {
    const base = i * S, nbase = (i + 1) * S;
    for (let s = 0; s < S; s++) beta[s] = 0;
    const a0 = w0[i], a1 = w1[i];
    for (let s = 0; s < S; s++) {
      const av = alpha[base + s];
      if (av === 0) continue;
      const n0 = t0[s], n1 = t1[s];
      if (n0 >= 0) beta[n0] += av * a0;
      if (n1 >= 0) beta[n1] += av * a1;
    }
    let sum = 0;
    for (let s = 0; s < S; s++) sum += beta[s];
    if (sum === 0) return false;
    const inv = 1 / sum;
    for (let s = 0; s < S; s++) alpha[nbase + s] = beta[s] * inv;
  }
  for (let s = 0; s < S; s++) beta[L * S + s] = accept[s] ? 1 : 0;
  {
    let sum = 0;
    for (let s = 0; s < S; s++) sum += beta[L * S + s];
    if (sum === 0) return false;
    const inv = 1 / sum;
    for (let s = 0; s < S; s++) beta[L * S + s] *= inv;
  }
  for (let i = L - 1; i >= 0; i--) {
    const base = i * S, nbase = (i + 1) * S;
    const a0 = w0[i], a1 = w1[i];
    for (let s = 0; s < S; s++) {
      let v = 0;
      const n0 = t0[s], n1 = t1[s];
      if (n0 >= 0) v += a0 * beta[nbase + n0];
      if (n1 >= 0) v += a1 * beta[nbase + n1];
      beta[base + s] = v;
    }
    let sum = 0;
    for (let s = 0; s < S; s++) sum += beta[base + s];
    if (sum === 0) return false;
    const inv = 1 / sum;
    for (let s = 0; s < S; s++) beta[base + s] *= inv;
  }
  for (let i = 0; i < L; i++) {
    const base = i * S, nbase = (i + 1) * S;
    let num1 = 0, num0 = 0;
    for (let s = 0; s < S; s++) {
      const av = alpha[base + s];
      if (av === 0) continue;
      const n0 = t0[s], n1 = t1[s];
      if (n0 >= 0) num0 += av * w0[i] * beta[nbase + n0];
      if (n1 >= 0) num1 += av * w1[i] * beta[nbase + n1];
    }
    if (num0 === 0 && num1 === 0) return false;
    if (num0 === 0) out[i] = BP_CLAMP;
    else if (num1 === 0) out[i] = -BP_CLAMP;
    else out[i] = bpClamp(Math.log(num1 / num0));
  }
  return true;
}

function bpScratch(L, S) {
  return {
    alpha: new Float64Array((L + 1) * S),
    beta: new Float64Array((L + 1) * S),
    w0: new Float64Array(L),
    w1: new Float64Array(L),
  };
}

// BP state: automata + scratch built once, messages carried across calls,
// so a run can be continued (warm start) instead of restarted. Running
// 30 iterations then 15 more equals a fresh 45-iteration run (the update
// is deterministic and the state is just the messages).
function bpInit(p) {
  const { width: W, height: H } = p;
  const rowAuto = p.rows.map((c) => buildAutomaton(c));
  const colAuto = p.cols.map((c) => buildAutomaton(c));
  return {
    p,
    rowAuto,
    colAuto,
    rowScratch: rowAuto.map((a) => bpScratch(W, a.S)),
    colScratch: colAuto.map((a) => bpScratch(H, a.S)),
    logOdds: new Float64Array(Math.max(W, H)),
    out: new Float64Array(Math.max(W, H)),
    fixedLine: new Int8Array(Math.max(W, H)),
    msgR: new Float64Array(W * H),
    msgC: new Float64Array(W * H),
    fixed: new Int8Array(W * H).fill(-1),
    iters: 0,
  };
}

// Run `addIters` more loopy-BP iterations on the state (damping fixed per
// state use). Returns false if a line factor finds no placement.
function bpRun(st, addIters, damping) {
  const { p, rowAuto, colAuto, rowScratch, colScratch, logOdds, out, fixedLine, msgR, msgC, fixed } = st;
  const { width: W, height: H } = p;
  let ok = true;
  for (let it = 0; it < addIters; it++) {
    st.iters++;
    let maxDelta = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) { logOdds[x] = msgC[y * W + x]; fixedLine[x] = fixed[y * W + x]; }
      if (!lineBeliefs(rowAuto[y], W, logOdds, fixedLine, out, rowScratch[y])) { ok = false; break; }
      for (let x = 0; x < W; x++) {
        const nv = bpClamp(damping * (out[x] - logOdds[x]) + (1 - damping) * msgR[y * W + x]);
        const d = Math.abs(nv - msgR[y * W + x]);
        if (d > maxDelta) maxDelta = d;
        msgR[y * W + x] = nv;
      }
    }
    if (!ok) break;
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) { logOdds[y] = msgR[y * W + x]; fixedLine[y] = fixed[y * W + x]; }
      if (!lineBeliefs(colAuto[x], H, logOdds, fixedLine, out, colScratch[x])) { ok = false; break; }
      for (let y = 0; y < H; y++) {
        const nv = bpClamp(damping * (out[y] - logOdds[y]) + (1 - damping) * msgC[y * W + x]);
        const d = Math.abs(nv - msgC[y * W + x]);
        if (d > maxDelta) maxDelta = d;
        msgC[y * W + x] = nv;
      }
    }
    if (!ok) break;
    if (maxDelta < 1e-3) break;
  }
  return ok;
}

function bpThresholdGrid(p, iters, damping) {
  const st = bpInit(p);
  bpRun(st, iters, damping);
  const { width: W, height: H } = p;
  const grid = new Uint8Array(W * H);
  const bel = new Float64Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const lo = st.msgR[i] + st.msgC[i];
    bel[i] = lo;
    grid[i] = lo > 0 ? 1 : 0;
  }
  return { grid, bel, st };
}

function badLines(p, grid) {
  const { width: W, height: H } = p;
  const clueOf = (cells, n) => {
    const out = []; let run = 0;
    for (let i = 0; i < n; i++) { if (cells[i]) run++; else if (run) { out.push(run); run = 0; } }
    if (run) out.push(run);
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const buf = new Uint8Array(Math.max(W, H));
  const badR = new Set(), badC = new Set();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) buf[x] = grid[y * W + x];
    if (!same(clueOf(buf, W), p.rows[y])) badR.add(y);
  }
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) buf[y] = grid[y * W + x];
    if (!same(clueOf(buf, H), p.cols[x])) badC.add(x);
  }
  return { badR, badC };
}

// Partial grid for the exact finish: cells of violated lines (and, for
// mode 'unc4', low-confidence cells) left unknown, the rest fixed to the
// BP grid. Returns an Int8Array in U/F/E.
function buildPartial(p, grid, bel, bad, mode) {
  const { width: W, height: H } = p;
  const partial = new Int8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let free = bad.badR.has(y) || bad.badC.has(x);
    if (mode === 'unc4' && Math.abs(bel[i]) < 4) free = true;
    partial[i] = free ? U : (grid[i] ? F : E);
  }
  return partial;
}

// One exact finish attempt from a BP grid. Returns the solved grid or null.
// method 'probe': DFS with probing at every node — fails fast on an
// unsatisfiable partial grid (a few hundred line solves) and solves fast
// when satisfiable. method 'dfs': plain propagation DFS, no probing —
// much cheaper per node, so it finds a solution far faster when the grid
// IS satisfiable (i008 rescue: 2k work vs 30k with probing), but it burns
// its budget instead of proving unsatisfiability, so it is only used for
// the rescue attempt with a capped budget.
function tryFinish(p, grid, bel, bad, mode, workBudget, method) {
  const partial = buildPartial(p, grid, bel, bad, mode);
  const solver = new Solver(p);
  const solved = method === 'dfs'
    ? solver.solveDFS(workBudget, partial)
    : solver.solveProbing(workBudget, workBudget, partial);
  if (solved && verify(p, solved)) return solved;
  return null;
}

// Big-puzzle driver: BP + partial-fix + exact finish, with a retry ladder.
// Budgets are work-counted (line solves); BP iterations are fixed counts.
// (Iterative deepening 30 -> 45 -> 55 was tried and reverted: the finish
// probes on the less-converged intermediate grids cost more than the BP
// iterations saved. A single BP(55) run is faster overall.)
// The thresholded grid at 55 iterations is identical to BP(60)'s on all
// four practice big puzzles (measured cell-by-cell diff 0), while BP(50)
// still differs by 2-5 cells and fails i010. Do not go below 55.
function bpSolveBig(p) {
  const { width: W, height: H } = p;
  const bp1 = bpThresholdGrid(p, 55, 0.5);
  const bad1 = badLines(p, bp1.grid);
  let sol = tryFinish(p, bp1.grid, bp1.bel, bad1, 'badlines', 30000, 'probe');
  if (sol) return sol;
  sol = tryFinish(p, bp1.grid, bp1.bel, bad1, 'unc4', 30000, 'probe');
  if (sol) return sol;
  // Rescue: a different BP fixed point (damping 0.3, 45 iterations) differs
  // in ~140 cells, exposing a different wrong fixed cell. 45 (not 60):
  // BP(60,0.3) does not rescue i008, BP(45,0.3) does. (BP(30,0.3) also
  // rescues i008 but only with probing, not with the DFS finish used here.)
  const bp2 = bpThresholdGrid(p, 45, 0.3);
  const bad2 = badLines(p, bp2.grid);
  sol = tryFinish(p, bp2.grid, bp2.bel, bad2, 'unc4', 20000, 'dfs');
  if (sol) return sol;
  // Fallback: the BP threshold grid (satisfies most lines; valid format).
  const g = new Int8Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = bp1.grid[i] ? F : E;
  return g;
}

// ---------- per-puzzle driver ----------
// Work budgets (line solves for exact search). Sized from practice
// measurements so the whole set stays well inside the 60 s wall: small
// puzzles solve in <1k work, i005 (44x43) in 76k, i006 (49x40) in 9k.
// The 60-70 puzzles resist exact search (one probe pass deduces ~1 cell),
// so they get a token exact budget first, then the BP pipeline.
function budgetsFor(maxSide) {
  if (maxSide <= 30) return { work: 50000, probeCap: 50000 };
  if (maxSide <= 50) return { work: 200000, probeCap: 200000 };
  return { work: 40000, probeCap: 40000 };
}

function solvePuzzle(p) {
  const maxSide = Math.max(p.width, p.height);
  // Big puzzles resist exact search (a full probe pass deduces ~1 cell for
  // ~40k line solves), so skip it there and go straight to the BP pipeline.
  if (maxSide >= 60) return bpSolveBig(p);
  const b = budgetsFor(maxSide);
  const solver = new Solver(p);
  const solved = solver.solveProbing(b.work, b.probeCap);
  if (solved) return solved;
  if (solver.fallbackGrid) return solver.fallbackGrid;
  const g = new Int8Array(p.width * p.height);
  solver.propagate(g, null);
  return g;
}

// ---------- main: /input/<id>/puzzle.txt -> /output/<id>/solution.txt ----------
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const ids = readdirSync(I).sort();
ids.forEach((id) => {
  const p = readPuzzle(readFileSync(join(I, id, 'puzzle.txt'), 'utf8'));
  const grid = solvePuzzle(p);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), gridText(p, grid));
});
