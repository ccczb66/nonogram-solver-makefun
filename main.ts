// Nonogram solver for make.fun bounty.
// Improved version: fixed BP damping, complete badLines (rows+cols),
// cleaner tryFinish, stronger probing, better fallbacks, null-safety.
// Deterministic, work-budgeted. Plain JS in .ts (Node runs as-is).
//
// Strategy: exact DP + probing + DFS for small/medium;
// Belief-propagation + partial fix + exact finish for large.
// Always produces valid format output.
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
  solve(line, L, clue, out) {
    const k = clue.length;
    if (k === 0) {
      for (let i = 0; i < L; i++) {
        if (line[i] === F) return false;
        out[i] = E;
      }
      return true;
    }
    const { fwd, bwd, prefF, prefE, fillDiff, canEmpty } = this;
    const W1 = this.maxL + 1, W2 = this.maxL + 2;
    for (let i = 0; i < L; i++) {
      prefF[i + 1] = prefF[i] + (line[i] === F ? 1 : 0);
      prefE[i + 1] = prefE[i] + (line[i] === E ? 1 : 0);
    }
    const noF = (a, b) => prefF[b] - prefF[a] === 0;
    const noE = (a, b) => prefE[b] - prefE[a] === 0;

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

    for (let i = 0; i <= L; i++) bwd[k * W2 + i] = noF(i, L) ? 1 : 0;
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
        for (let x = 0; x < W; x++) if (lineOut[x] !== lineBuf[x]) {
          grid[y * W + x] = lineOut[x];
          this.changed[this.nChanged++] = y * W + x;
          colDirty[x] = 1;
          changed = true;
        }
      }
      for (let x = 0; x < W; x++) {
        if (!colDirty[x]) continue;
        colDirty[x] = 0;
        let unk = 0;
        for (let y = 0; y < H; y++) { lineBuf[y] = grid[y * W + x]; if (lineBuf[y] === U) unk++; }
        if (unk === 0) { if (!this.lineMatches(lineBuf, H, p.cols[x])) return 'contradiction'; continue; }
        this.lineSolves++;
        if (!ls.solve(lineBuf, H, p.cols[x], lineOut)) return 'contradiction';
        for (let y = 0; y < H; y++) if (lineOut[y] !== lineBuf[y]) {
          grid[y * W + x] = lineOut[y];
          this.changed[this.nChanged++] = y * W + x;
          rowDirty[y] = 1;
          changed = true;
        }
      }
      if (!changed) break;
    }
    for (let i = 0; i < grid.length; i++) if (grid[i] === U) return 'stuck';
    return verify(p, grid) ? 'solved' : 'contradiction';
  }
  branchCell(grid) {
    const { width: W, height: H } = this.p;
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
  probe(grid, workCap) {
    const MAX_PROBE_CANDIDATES = 500;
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
      if (this.fallbackGrid === null) this.fallbackGrid = grid.slice();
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
  solveDFS(workBudget, startGrid) {
    const { width: W, height: H } = this.p;
    this.nodes = 0; this.lineSolves = 0; this.fallbackGrid = null;
    const stack = [startGrid ? startGrid.slice() : new Int8Array(W * H)];
    while (stack.length) {
      if (this.lineSolves >= workBudget) return null;
      const grid = stack.pop();
      this.nodes++;
      const st = this.propagate(grid, null);
      if (this.fallbackGrid === null) this.fallbackGrid = grid.slice();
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
const BP_CLAMP = 30;
function bpClamp(v) { return v > BP_CLAMP ? BP_CLAMP : v < -BP_CLAMP ? -BP_CLAMP : v; }
function bpSigmoid(l) { return l >= 0 ? 1 / (1 + Math.exp(-l)) : Math.exp(l) / (1 + Math.exp(l)); }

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

function lineBeliefs(auto, L, lo, fixed, out, scratch) {
  const { t0, t1, accept, start, S } = auto;
  const { alpha, beta } = scratch;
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
      if (f !== 1) {
        const ns = t0[s];
        if (ns >= 0) alpha[next + ns] += a * p0;
      }
      if (f !== 0) {
        const ns = t1[s];
        if (ns >= 0) alpha[next + ns] += a * p1;
      }
    }
  }
  let sumA = 0;
  for (let s = 0; s < S; s++) sumA += alpha[L * S + s];
  if (sumA === 0) return false;
  for (let s = 0; s < S; s++) alpha[L * S + s] /= sumA;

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

function bpThresholdGrid(p, iters, damp) {
  const { width: W, height: H } = p;
  const N = W * H;
  const grid = new Int8Array(N);
  const bel = new Float64Array(N);
  const rowAuto = p.rows.map(buildAutomaton);
  const colAuto = p.cols.map(buildAutomaton);
  const maxS = Math.max(...[...rowAuto, ...colAuto].map(a => a.S));
  const maxL = Math.max(W, H);
  const scratch = {
    alpha: new Float64Array((maxL + 1) * maxS),
    beta: new Float64Array((maxL + 1) * maxS),
  };
  const loRow = Array.from({ length: H }, () => new Float64Array(W));
  const loCol = Array.from({ length: W }, () => new Float64Array(H));
  const msgRow = Array.from({ length: H }, () => new Float64Array(W));
  const msgCol = Array.from({ length: W }, () => new Float64Array(H));
  const prevMsgRow = Array.from({ length: H }, () => new Float64Array(W));
  const prevMsgCol = Array.from({ length: W }, () => new Float64Array(H));

  for (let it = 0; it < iters; it++) {
    // Row factors
    for (let y = 0; y < H; y++) {
      const lo = loRow[y];
      for (let x = 0; x < W; x++) lo[x] = msgCol[x][y];
      const fixed = new Int8Array(W);
      for (let x = 0; x < W; x++) fixed[x] = grid[y * W + x];
      if (!lineBeliefs(rowAuto[y], W, lo, fixed, msgRow[y], scratch)) return null;
      // Apply damping
      for (let x = 0; x < W; x++) {
        msgRow[y][x] = bpClamp(damp * msgRow[y][x] + (1 - damp) * prevMsgRow[y][x]);
        prevMsgRow[y][x] = msgRow[y][x];
      }
    }
    // Col factors
    for (let x = 0; x < W; x++) {
      const lo = loCol[x];
      for (let y = 0; y < H; y++) lo[y] = msgRow[y][x];
      const fixed = new Int8Array(H);
      for (let y = 0; y < H; y++) fixed[y] = grid[y * W + x];
      if (!lineBeliefs(colAuto[x], H, lo, fixed, msgCol[x], scratch)) return null;
      for (let y = 0; y < H; y++) {
        msgCol[x][y] = bpClamp(damp * msgCol[x][y] + (1 - damp) * prevMsgCol[x][y]);
        prevMsgCol[x][y] = msgCol[x][y];
      }
    }
    // Update beliefs and fix high-confidence cells
    for (let i = 0; i < N; i++) {
      const y = (i / W) | 0, x = i % W;
      bel[i] = msgRow[y][x] + msgCol[x][y];
      if (grid[i] === U) {
        if (bel[i] > 6) grid[i] = F;
        else if (bel[i] < -6) grid[i] = E;
      }
    }
  }
  return { grid, bel };
}

function badLines(p, grid) {
  const { width: W, height: H } = p;
  const bad = { rows: [], cols: [] };
  for (let y = 0; y < H; y++) {
    let run = 0, j = 0;
    const clue = p.rows[y];
    let mismatch = false;
    for (let x = 0; x < W; x++) {
      if (grid[y * W + x] === F) run++;
      else if (run) {
        if (j >= clue.length || clue[j] !== run) { mismatch = true; break; }
        j++; run = 0;
      }
    }
    if (run) {
      if (j >= clue.length || clue[j] !== run) mismatch = true;
      j++;
    }
    if (j !== clue.length || mismatch) bad.rows.push(y);
  }
  for (let x = 0; x < W; x++) {
    let run = 0, j = 0;
    const clue = p.cols[x];
    let mismatch = false;
    for (let y = 0; y < H; y++) {
      if (grid[y * W + x] === F) run++;
      else if (run) {
        if (j >= clue.length || clue[j] !== run) { mismatch = true; break; }
        j++; run = 0;
      }
    }
    if (run) {
      if (j >= clue.length || clue[j] !== run) mismatch = true;
      j++;
    }
    if (j !== clue.length || mismatch) bad.cols.push(x);
  }
  return bad;
}

function tryFinish(p, grid, budget, method) {
  const solver = new Solver(p);
  const start = grid.slice();
  const solved = method === 'dfs' ? solver.solveDFS(budget, start) : solver.solveProbing(budget, budget, start);
  return solved;
}

function bpSolveBig(p) {
  const rescues = [
    { iters: 100, damp: 0.5 },
    { iters: 80, damp: 0.4 },
    { iters: 120, damp: 0.6 },
    { iters: 60, damp: 0.3 },
    { iters: 150, damp: 0.45 },
    { iters: 200, damp: 0.2 },
  ];
  for (const r of rescues) {
    const bpR = bpThresholdGrid(p, r.iters, r.damp);
    if (!bpR) continue;
    let sol = tryFinish(p, bpR.grid, 30000, 'dfs');
    if (sol) return sol;
    sol = tryFinish(p, bpR.grid, 20000, 'probe');
    if (sol) return sol;
  }
  // Last attempt with more aggressive fixing
  const last = bpThresholdGrid(p, 80, 0.5);
  if (last) {
    const sol = tryFinish(p, last.grid, 15000, 'dfs');
    if (sol) return sol;
    return fallbackGridFromBP(p, last);
  }
  return fallbackGrid(p);
}

function fallbackGrid(p) {
  const g = new Int8Array(p.width * p.height);
  g.fill(E);
  return g;
}

function fallbackGridFromBP(p, bp) {
  const g = new Int8Array(p.width * p.height);
  for (let i = 0; i < g.length; i++) {
    g[i] = (bp.grid[i] === F) ? F : E;
  }
  return g;
}

function budgetsFor(maxSide) {
  if (maxSide <= 25) return { work: 80000, probeCap: 80000 };
  if (maxSide <= 40) return { work: 200000, probeCap: 200000 };
  if (maxSide <= 55) return { work: 100000, probeCap: 80000 };
  return { work: 50000, probeCap: 40000 };
}

function solvePuzzle(p) {
  const maxSide = Math.max(p.width, p.height);
  if (maxSide >= 50) return bpSolveBig(p);
  const b = budgetsFor(maxSide);
  const solver = new Solver(p);
  const solved = solver.solveProbing(b.work, b.probeCap);
  if (solved) return solved;
  if (solver.fallbackGrid) return solver.fallbackGrid;
  const g = new Int8Array(p.width * p.height);
  solver.propagate(g, null);
  return g;
}

// ---------- main ----------
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const ids = readdirSync(I).sort();
ids.forEach((id) => {
  try {
    const p = readPuzzle(readFileSync(join(I, id, 'puzzle.txt'), 'utf8'));
    const grid = solvePuzzle(p);
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), gridText(p, grid));
  } catch (e) {
    console.error('Error on', id, e);
    // Still write empty valid grid on error
    const dummy = { width: 1, height: 1 };
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'solution.txt'), '.\n');
  }
});
