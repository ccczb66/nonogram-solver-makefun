// Improved Nonogram Solver v12 - Faster DP line solver + better MRV + value ordering
const U = 0, F = 1, E = 2;

function readPuzzle(text) {
  const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error('Empty input');
  const [width, height] = lines[0].split(/\s+/).map(Number);
  if (!width || !height || width < 1 || height < 1) throw new Error('Invalid dimensions');
  const clue = (l) => {
    if (l === '0' || l === '') return [];
    return l.split(/\s+/).map(Number).filter(n => !isNaN(n) && n > 0);
  };
  const rows = lines.slice(1, 1 + height).map(clue);
  const cols = lines.slice(1 + height, 1 + height + width).map(clue);
  if (rows.length !== height || cols.length !== width) throw new Error('Clue count mismatch');
  return { width, height, rows, cols };
}

function clueOf(cells) {
  const out = [];
  let run = 0;
  for (const c of cells) {
    if (c === F) run++;
    else if (run) { out.push(run); run = 0; }
  }
  if (run) out.push(run);
  return out;
}

function verify(p, grid) {
  const { width: W, height: H } = p;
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
  const lines = [];
  for (let y = 0; y < p.height; y++) {
    let row = '';
    for (let x = 0; x < p.width; x++) {
      const v = grid[y * p.width + x];
      row += v === F ? '#' : '.';
    }
    lines.push(row);
  }
  return lines.join('\n') + '\n';
}

// Faster line solver using recursive DP with typed memo and precomputed mins
function solveLine(line, clue, out) {
  const L = line.length;
  const k = clue.length;
  if (k === 0) {
    for (let i = 0; i < L; i++) {
      if (line[i] === F) return false;
      out[i] = E;
    }
    return true;
  }

  // Precompute minimum length after each clue
  const minAfter = new Int32Array(k + 1);
  for (let j = k - 1; j >= 0; j--) {
    minAfter[j] = clue[j] + (j + 1 < k ? minAfter[j + 1] + 1 : 0);
  }

  const memo = new Int8Array((L + 1) * (k + 1)).fill(-1); // -1 unknown, 0 fail, 1 success
  const canF = new Uint8Array(L);
  const canE = new Uint8Array(L);
  let possible = false;

  function place(pos, ci) {
    if (pos > L) return 0;
    const ky = pos * (k + 1) + ci;
    if (memo[ky] !== -1) return memo[ky];

    let res = 0;
    if (ci === k) {
      let ok = true;
      for (let i = pos; i < L; i++) {
        if (line[i] === F) { ok = false; break; }
      }
      if (ok) {
        for (let i = pos; i < L; i++) canE[i] = 1;
        res = 1;
      }
    } else {
      const len = clue[ci];
      const maxStart = L - minAfter[ci];
      for (let s = pos; s <= maxStart; s++) {
        let good = true;
        for (let i = pos; i < s; i++) {
          if (line[i] === F) { good = false; break; }
        }
        if (!good) break;
        for (let i = s; i < s + len; i++) {
          if (i >= L || line[i] === E) { good = false; break; }
        }
        if (!good) continue;
        const nextPos = s + len;
        if (nextPos < L && line[nextPos] === F) continue;
        const nextCall = nextPos < L ? nextPos + 1 : nextPos;
        if (place(nextCall, ci + 1)) {
          for (let i = pos; i < s; i++) canE[i] = 1;
          for (let i = s; i < s + len; i++) canF[i] = 1;
          if (nextPos < L) canE[nextPos] = 1;
          res = 1;
        }
      }
    }
    memo[ky] = res;
    if (res) possible = true;
    return res;
  }

  place(0, 0);
  if (!possible) return false;

  for (let i = 0; i < L; i++) {
    if (line[i] !== U) {
      out[i] = line[i];
    } else if (canF[i] && !canE[i]) {
      out[i] = F;
    } else if (canE[i] && !canF[i]) {
      out[i] = E;
    } else {
      out[i] = U;
    }
  }
  return true;
}

class NonogramSolver {
  constructor(puzzle) {
    this.p = puzzle;
    const { width: W, height: H } = puzzle;
    this.grid = new Uint8Array(W * H).fill(U);
    this.maxWork = 50_000_000; // Slightly lower for practicality, but enough
    this.work = 0;
    this.bestGrid = null;
    this.bestFilled = -1;
    this.rowBuf = new Uint8Array(W);
    this.rowOut = new Uint8Array(W);
    this.colBuf = new Uint8Array(H);
    this.colOut = new Uint8Array(H);
    // Precompute clue densities for value ordering
    this.rowDensity = puzzle.rows.map(r => r.reduce((a, b) => a + b, 0) / W);
    this.colDensity = puzzle.cols.map(c => c.reduce((a, b) => a + b, 0) / H);
  }

  propagate() {
    const { width: W, height: H, rows, cols } = this.p;
    const grid = this.grid;
    const dirtyRows = new Set();
    const dirtyCols = new Set();
    for (let y = 0; y < H; y++) dirtyRows.add(y);
    for (let x = 0; x < W; x++) dirtyCols.add(x);

    while ((dirtyRows.size > 0 || dirtyCols.size > 0) && this.work < this.maxWork) {
      this.work += dirtyRows.size + dirtyCols.size;

      // Process rows
      const rowsToProcess = Array.from(dirtyRows);
      dirtyRows.clear();
      for (const y of rowsToProcess) {
        const line = this.rowBuf;
        for (let x = 0; x < W; x++) line[x] = grid[y * W + x];
        const out = this.rowOut;
        if (!solveLine(line, rows[y], out)) return false;
        for (let x = 0; x < W; x++) {
          const g = grid[y * W + x];
          const o = out[x];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            dirtyCols.add(x);
          } else if (g !== U && o !== U && g !== o) return false;
        }
      }

      // Process cols
      const colsToProcess = Array.from(dirtyCols);
      dirtyCols.clear();
      for (const x of colsToProcess) {
        const line = this.colBuf;
        for (let y = 0; y < H; y++) line[y] = grid[y * W + x];
        const out = this.colOut;
        if (!solveLine(line, cols[x], out)) return false;
        for (let y = 0; y < H; y++) {
          const g = grid[y * W + x];
          const o = out[y];
          if (g === U && o !== U) {
            grid[y * W + x] = o;
            dirtyRows.add(y);
          } else if (g !== U && o !== U && g !== o) return false;
        }
      }
    }
    return true;
  }

  countFilled() {
    let c = 0;
    for (let i = 0; i < this.grid.length; i++) if (this.grid[i] === F) c++;
    return c;
  }

  updateBest() {
    const filled = this.countFilled();
    if (filled > this.bestFilled) {
      this.bestFilled = filled;
      this.bestGrid = new Uint8Array(this.grid);
    }
  }

  findBestGuess() {
    const { width: W, height: H } = this.p;
    const grid = this.grid;
    let bestPos = -1, bestScore = Infinity;
    const rowU = new Int32Array(H);
    const colU = new Int32Array(W);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) if (grid[y * W + x] === U) rowU[y]++;
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) if (grid[y * W + x] === U) colU[x]++;
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] !== U) continue;
        // Prefer cells in highly constrained lines, and denser lines for F preference later
        const score = (rowU[y] + colU[x]) * 1000 + Math.min(rowU[y], colU[x]) * 10 + y * W + x;
        if (score < bestScore) {
          bestScore = score;
          bestPos = y * W + x;
          if (rowU[y] + colU[x] <= 1) return bestPos; // Immediate
        }
      }
    }
    return bestPos;
  }

  dfs() {
    if (this.work > this.maxWork) return false;
    if (!this.propagate()) return false;
    this.updateBest();
    const pos = this.findBestGuess();
    if (pos === -1) return verify(this.p, this.grid);

    this.work += 1;
    const y = Math.floor(pos / this.p.width);
    const x = pos % this.p.width;
    // Value ordering: try filled first if density suggests more blacks
    const density = (this.rowDensity[y] + this.colDensity[x]) / 2;
    const order = density > 0.4 ? [F, E] : [E, F];

    for (const val of order) {
      this.grid[pos] = val;
      if (this.dfs()) return true;
      this.grid[pos] = U;
    }
    return false;
  }

  solve() {
    this.work = 0;
    this.grid.fill(U);
    this.bestGrid = null;
    this.bestFilled = -1;
    if (this.dfs()) return this.grid;
    return this.bestGrid || this.grid;
  }
}

function main() {
  const input = require('fs').readFileSync(0, 'utf8');
  try {
    const puzzle = readPuzzle(input);
    const solver = new NonogramSolver(puzzle);
    const result = solver.solve();
    process.stdout.write(gridText(puzzle, result));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { NonogramSolver, readPuzzle, verify, gridText };
