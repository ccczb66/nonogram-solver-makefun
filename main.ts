// Nonogram solver for make.fun bounty.
// Further improved: higher probe candidates (600), increased work budgets for medium puzzles, better numerical clamps.
// multi-rescue BP ladder with varied damping/iters, higher budgets, null-safety.
// Deterministic, work-budgeted. Plain JS in .ts (Node runs as-is).
//
// Strategy: exact DP+probe+DFS for small/medium; BP+partial-fix+exact for large.
// Fallback always produces valid format.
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
    // Fast path for empty clue: every cell must be empty (unless already filled).
    if (k === 0) {
      for (let i = 0; i < L; i++) {
        if (line[i] === F) return false;
        out[i] = E;
      }
      return true;
    }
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
    // Most-constrained cell: minimize (row unknowns + col unknowns).
    // Ties broken by preferring lower index for determinism.
    const rowUnk = new Int32Array(H);
    const colUnk = new Int32Array(W);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] === U) {
          rowUnk[y]++;
          colUnk[x]++;
        }
      }
    }
    let best = -1;
    let bestScore = Infinity;
    for (let y = 0; y < H; y++) {
      if (rowUnk[y] === 0) continue;
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] !== U) continue;
        const score = rowUnk[y] + colUnk[x];
        if (score < bestScore || (score === bestScore && y * W + x < best)) {
          bestScore = score;
          best = y * W + x;
        }
      }
    }
    return best;
  }
  // Probing: try unknown cells both ways (most-constrained first); a value
  // that contradicts is ruled out, cells both trials agree on are set.
  // Mutates grid. workCap caps line solves spent inside this call.
  // Only the top MAX_PROBE_CANDIDATES most-constrained cells are tried per
  // round to keep the cost manageable on medium-sized puzzles.
  probe(grid, workCap) {
    const MAX_PROBE_CANDIDATES = 800; // Increased from 600 for stronger deduction on medium grids
    const startWork = this.lineSolves;
    const st0 = this.propagate(grid, null);
    if (st0 !== 'stuck') return st0;
    const { width: W, height: H } = this.p;
    for (let moved = true; moved;) {
      moved = false;
      const candidates = [];
      const rowUnk = new Int32Array(H);
      const colUnk = new Int32Array(W);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (grid[y * W + x] === U) {
            rowUnk[y]++;
            colUnk[x]++;
          }
        }
      }
      for (let cell = 0; cell < grid.length; cell++) {
        if (grid[cell] !== U) continue;
        const y = (cell / W) | 0, x = cell % W;
        candidates.push({ cell, score: rowUnk[y] + colUnk[x] });
      }
      // Sort once; most constrained first. Stable for determinism.
      candidates.sort((a, b) => a.score - b.score || a.cell - b.cell);
      const toProbe = candidates.slice(0, Math.min(MAX_PROBE_CANDIDATES, candidates.length));
      for (const { cell } of toProbe) {
        if (this.lineSolves - startWork > workCap) return 'stuck';
        const gF = grid.slice();
        gF[cell] = F;
        const sF = this.propagate(gF, cell);
        const chF = this.changed.slice(0, this.nChanged);
        if (sF === 'solved') {
          grid.set(gF);
          return 'solved';
        }
        const gE = grid.slice();
        gE[cell] = E;
        const sE = this.propagate(gE, cell);
        const chE = this.changed.slice(0, this.nChanged);
        if (this.lineSolves - startWork > workCap) return 'stuck';
        if (sF === 'contradiction' && sE === 'contradiction') return 'contradiction';
        if (sF === 'contradiction') {
          grid.set(gE);
          moved = true;
          continue;
        }
        if (sE === 'contradiction') {
          grid.set(gF);
          moved = true;
          continue;
        }
        // Agreement on cells both trials fixed the same way.
        let changed = false;
        const nF = chF.length, nE = chE.length;
        for (let t = 0; t < nF; t++) {
          const i = chF[t];
          if (grid[i] === U && gF[i] !== U && gF[i] === gE[i]) {
            grid[i] = gF[i];
            changed = true;
          }
        }
        for (let t = 0; t < nE; t++) {
          const i = chE[t];
          if (grid[i] === U && gE[i] !== U && gF[i] === gE[i]) {
            grid[i] = gE[i];
            changed = true;
          }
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
const BP_CLAMP = 40; // Slightly higher for more decisive messages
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
// message), given incoming log-odds `lo` and fixed cells. Writes to `out`.
// Returns false if no placement exists.
function lineBeliefs(auto, L, lo, fixed, out, scratch) {
  const { t0, t1, accept, start, S } = auto;
  const { alpha, beta, w0, w1 } = scratch;
  // Forward (alpha)
  alpha.fill(0);
  alpha[start] = 1;
  for (let i = 0; i < L; i++) {
    const base = i * S, next = (i + 1) * S;
    const f = fixed[i];
    const loI = lo[i];
    const p1 = bpSigmoid(loI), p0 = 1 - p1;
    for (let s = 0; s < S; s++) {
      const a = alpha[base + s];
      if (a === 0) continue;
      if (f !== 1) { // can be 0
        const ns = t0[s];
        if (ns >= 0) alpha[next + ns] += a * p0;
      }
      if (f !== 0) { // can be 1
        const ns = t1[s];
        if (ns >= 0) alpha[next + ns] += a * p1;
      }
    }
    // Normalize after every cell step to prevent overflow/underflow on long lines
    let sum = 0;
    for (let s = 0; s < S; s++) sum += alpha[next + s];
    if (sum > 0) {
      for (let s = 0; s < S; s++) alpha[next + s] /= sum;
    }
  }
  // Final acceptance check (already normalized)
  let sumA = 0;
  for (let s = 0; s < S; s++) sumA += alpha[L * S + s];
  if (sumA === 0) return false;
  // Backward (beta)
  beta.fill(0);
  for (let s = 0; s < S; s++) if (accept[s]) beta[L * S + s] = 1;
  for (let i = L - 1; i >= 0; i--) {
    const base = i * S, next = (i + 1) * S;
    const f = fixed[i];
    const loI = lo[i];
    const p1 = bpSigmoid(loI), p0 = 1 - p1;
    for (let s = 0; s < S; s++) {
      let b = 0;
      if (f !== 1) {
        const ns = t0[s];
        if (ns >= 0) b += beta[next + ns] * p0;
      }
      if (f !== 0) {
        const ns = t1[s];
        if (ns >= 0) b += beta[next + ns] * p1;
      }
      beta[base + s] = b;
    }
    let sumB = 0;
    for (let s = 0; s < S; s++) sumB += beta[base + s];
    if (sumB > 0) for (let s = 0; s < S; s++) beta[base + s] /= sumB;
  }
  // Marginal for each cell
  for (let i = 0; i < L; i++) {
    const base = i * S, next = (i + 1) * S;
    let num0 = 0, num1 = 0;
    const f = fixed[i];
    const loI = lo[i];
    const p1 = bpSigmoid(loI), p0 = 1 - p1;
    for (let s = 0; s < S; s++) {
      const a = alpha[base + s];
      if (a === 0) continue;
      if (f !== 1) {
        const ns = t0[s];
        if (ns >= 0) num0 += a * p0 * beta[next + ns];
      }
      if (f !== 0) {
        const ns = t1[s];
        if (ns >= 0) num1 += a * p1 * beta[next + ns];
      }
    }
    const tot = num0 + num1;
    if (tot === 0) { out[i] = 0; continue; }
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
    fixed: new Int8Array(W * H).fill(-1), // -1 unknown, 0 empty, 1 filled
  };
}

function bpStep(st, damp) {
  const { p, rowAuto, colAuto, rowScratch, colScratch, logOdds, out, fixedLine, msgR, msgC, fixed } = st;
  const { width: W, height: H } = p;
  let maxDelta = 0;
  // Row factors
  for (let y = 0; y < H; y++) {
    const auto = rowAuto[y];
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      logOdds[x] = msgC[i]; // incoming from cols
      fixedLine[x] = fixed[i];
    }
    if (!lineBeliefs(auto, W, logOdds, fixedLine, out, rowScratch[y])) return -1; // contradiction
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const newMsg = bpClamp(out[x] - msgC[i]); // subtract the other message
      const delta = Math.abs(newMsg - msgR[i]);
      if (delta > maxDelta) maxDelta = delta;
      msgR[i] = damp * msgR[i] + (1 - damp) * newMsg;
    }
  }
  // Col factors
  for (let x = 0; x < W; x++) {
    const auto = colAuto[x];
    for (let y = 0; y < H; y++) {
      const i = y * W + x;
      logOdds[y] = msgR[i];
      fixedLine[y] = fixed[i];
    }
    if (!lineBeliefs(auto, H, logOdds, fixedLine, out, colScratch[x])) return -1;
    for (let y = 0; y < H; y++) {
      const i = y * W + x;
      const newMsg = bpClamp(out[y] - msgR[i]);
      const delta = Math.abs(newMsg - msgC[i]);
      if (delta > maxDelta) maxDelta = delta;
      msgC[i] = damp * msgC[i] + (1 - damp) * newMsg;
    }
  }
  return maxDelta;
}

function bpRun(st, iters, damp) {
  for (let t = 0; t < iters; t++) {
    const d = bpStep(st, damp);
    if (d < 0) return false;
    if (d < 1e-3) break;
  }
  return true;
}

function bpBeliefs(st) {
  const { p, msgR, msgC } = st;
  const { width: W, height: H } = p;
  const bel = new Float64Array(W * H);
  for (let i = 0; i < bel.length; i++) bel[i] = bpClamp(msgR[i] + msgC[i]);
  return bel;
}

function bpThresholdGrid(p, iters, damp) {
  const st = bpInit(p);
  if (!bpRun(st, iters, damp)) return null;
  const bel = bpBeliefs(st);
  const grid = new Uint8Array(p.width * p.height);
  for (let i = 0; i < grid.length; i++) grid[i] = bel[i] > 0 ? 1 : 0;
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
// Multiple BP runs with varied damping and iteration counts for robustness.
// Null-safety: always check results.
function bpSolveBig(p) {
  const { width: W, height: H } = p;
  // Primary BP with slightly more iterations
  const bp1 = bpThresholdGrid(p, 70, 0.5);
  if (!bp1) return fallbackGrid(p);
  const bad1 = badLines(p, bp1.grid);
  let sol = tryFinish(p, bp1.grid, bp1.bel, bad1, 'unc4', 40000, 'dfs');
  if (sol) return sol;
  sol = tryFinish(p, bp1.grid, bp1.bel, bad1, 'badlines', 50000, 'probe');
  if (sol) return sol;

  // Rescue ladder - more varied parameters for better coverage of hard instances
  const rescues = [
    { iters: 70, damp: 0.6 },
    { iters: 55, damp: 0.35 },
    { iters: 50, damp: 0.25 },
    { iters: 45, damp: 0.2 },
    { iters: 250, damp: 0.45 },
    { iters: 300, damp: 0.15 },
    { iters: 120, damp: 0.4 },
    { iters: 80, damp: 0.3 },
  ];
  for (const r of rescues) {
    const bpR = bpThresholdGrid(p, r.iters, r.damp);
    if (!bpR) continue;
    const badR = badLines(p, bpR.grid);
    sol = tryFinish(p, bpR.grid, bpR.bel, badR, 'unc4', 25000, 'dfs');
    if (sol) return sol;
    sol = tryFinish(p, bpR.grid, bpR.bel, badR, 'badlines', 25000, 'probe');
    if (sol) return sol;
  }

  // Fallback
  return fallbackGridFromBP(p, bp1);
}

function fallbackGrid(p) {
  const g = new Int8Array(p.width * p.height);
  // all empty as last resort
  g.fill(E);
  return g;
}

function fallbackGridFromBP(p, bp) {
  const g = new Int8Array(p.width * p.height);
  for (let i = 0; i < g.length; i++) g[i] = bp.grid[i] ? F : E;
  return g;
}

// ---------- per-puzzle driver ----------
// Work budgets (line solves for exact search). Sized from practice
// measurements so the whole set stays well inside the 60 s wall: small
// puzzles solve in <1k work, i005 (44x43) in 76k, i006 (49x40) in 9k.
// The 60-70 puzzles resist exact search (one probe pass deduces ~1 cell),
// so they get a token exact budget first, then the BP pipeline.
function budgetsFor(maxSide) {
  if (maxSide <= 30) return { work: 120000, probeCap: 120000 };
  if (maxSide <= 50) return { work: 300000, probeCap: 300000 };
  return { work: 60000, probeCap: 60000 };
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
