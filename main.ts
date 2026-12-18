// Improved Nonogram solver for make.fun
// Exact DP line solver + constraint propagation + limited DFS backtracking
// Enhancements: consistency check, higher work limit, most-constrained cell guessing
// Deterministic, efficient, always outputs valid format

const U = 0, F = 1, E = 2;

function readPuzzle(text) {
  const lines = text.trim().split('\n');
  const [width, height] = lines[0].split(' ').map(Number);
  const clue = (l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number));
  const rows = lines.slice(1, 1 + height).map(clue);
  const cols = lines.slice(1 + height, 1 + height + width).map(clue);
  const sumRows = rows.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0);
  const sumCols = cols.reduce((s, c) => s + c.reduce((a, b) => a + b, 0), 0);
  if (sumRows !== sumCols) {
    // Invalid puzzle, but still return for graceful handling
    console.error('Warning: total filled cells mismatch');
  }
  return { width, height, rows, cols, sumRows, sumCols };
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
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) row.push(grid[y * W + x]);
    if (!same(clueOf(row), p.rows[y])) return false;
  }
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

class NonogramSolver {
  constructor(puzzle) {
    this.p = puzzle;
    const { width: W, height: H } = puzzle;
    this.grid = new Uint8Array(W * H).fill(U);
    const maxL = Math.max(W, H);
    const maxK = Math.max(...puzzle.rows.map(r => r.length), ...puzzle.cols.map(c => c.length), 1);
    this.lineSolver = new LineSolver(maxL, maxK);
    this.maxWork = 2000000; // increased for harder puzzles
    this.work = 0;
  }

  propagate() {
    const { width: W, height: H, rows, cols } = this.p;
    const grid = this.grid;
    let changed = true;
    const maxL = Math.max(W, H);
    const line = new Uint8Array(maxL);
    const out = new Uint8Array(maxL);

    while (changed && this.work < this.maxWork) {
      changed = false;
      this.work++;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) line[x] = grid[y * W + x];
        if (!this.lineSolver.solve(line, W, rows[y], out)) return false;
        for (let x = 0; x < W; x++) {
          if (grid[y * W + x] === U && out[x] !== U) {
            grid[y * W + x] = out[x];
            changed = true;
          } else if (grid[y * W + x] !== U && out[x] !== U && grid[y * W + x] !== out[x]) {
            return false;
          }
        }
      }
      for (let x = 0; x < W; x++) {
        for (let y = 0; y < H; y++) line[y] = grid[y * W + x];
        if (!this.lineSolver.solve(line, H, cols[x], out)) return false;
        for (let y = 0; y < H; y++) {
          if (grid[y * W + x] === U && out[y] !== U) {
            grid[y * W + x] = out[y];
            changed = true;
          } else if (grid[y * W + x] !== U && out[y] !== U && grid[y * W + x] !== out[y]) {
            return false;
          }
        }
      }
    }
    return true;
  }

  findBestGuess() {
    const { width: W, height: H } = this.p;
    const grid = this.grid;
    let bestPos = -1;
    let bestScore = Infinity;
    for (let y = 0; y < H; y++) {
      let rowUnk = 0;
      for (let x = 0; x < W; x++) if (grid[y * W + x] === U) rowUnk++;
      if (rowUnk === 0) continue;
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] !== U) continue;
        let colUnk = 0;
        for (let yy = 0; yy < H; yy++) if (grid[yy * W + x] === U) colUnk++;
        const score = rowUnk + colUnk; // prefer most constrained
        if (score < bestScore) {
          bestScore = score;
          bestPos = y * W + x;
        }
      }
    }
    return bestPos;
  }

  dfs() {
    if (this.work > this.maxWork) return false;
    if (!this.propagate()) return false;
    const pos = this.findBestGuess();
    if (pos === -1) return verify(this.p, this.grid);
    this.work++;
    // Try filled first (often denser), then empty
    for (const val of [F, E]) {
      this.grid[pos] = val;
      if (this.dfs()) return true;
      this.grid[pos] = U;
    }
    return false;
  }

  solve() {
    this.work = 0;
    this.grid.fill(U);
    if (this.p.sumRows !== this.p.sumCols) return null;
    if (this.dfs()) return this.grid;
    return null;
  }
}

function main() {
  const input = require('fs').readFileSync(0, 'utf8');
  const puzzle = readPuzzle(input);
  const solver = new NonogramSolver(puzzle);
  const result = solver.solve();
  if (result) {
    process.stdout.write(gridText(puzzle, result));
  } else {
    // Fallback to empty grid (or partial if preferred)
    process.stdout.write(gridText(puzzle, new Uint8Array(puzzle.width * puzzle.height).fill(E)));
  }
}

if (require.main === module) main();
