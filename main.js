const U = 0, F = 1, E = 2;

function readPuzzle(t) {
  const r = t.trim().split(/\r?\n/).filter(Boolean);
  const [W, H] = r[0].split(/\s+/).map(Number);
  const parse = (line) => {
    const s = line.trim();
    if (!s || s === '0') return [];
    return s.split(/\s+/).map(Number).filter(n => n > 0);
  };
  return { W, H, rows: r.slice(1, 1 + H).map(parse), cols: r.slice(1 + H).map(parse) };
}

function extractRuns(cells) {
  const runs = [];
  let cnt = 0;
  for (const c of cells) {
    if (c === F) cnt++;
    else if (cnt) { runs.push(cnt); cnt = 0; }
  }
  if (cnt) runs.push(cnt);
  return runs;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function verify(p, grid) {
  const { W, H, rows, cols } = p;
  for (let r = 0; r < H; r++) {
    if (!arraysEqual(extractRuns(grid.subarray(r * W, (r + 1) * W)), rows[r])) return false;
  }
  for (let c = 0; c < W; c++) {
    const line = [];
    for (let r = 0; r < H; r++) line.push(grid[r * W + c]);
    if (!arraysEqual(extractRuns(line), cols[c])) return false;
  }
  return true;
}

function gridText(p, grid) {
  const { W, H } = p;
  return Array.from({ length: H }, (_, r) =>
    Array.from({ length: W }, (_, c) => grid[r * W + c] === F ? '#' : '.').join('')
  ).join('\n');
}

class LineSolver {
  constructor(m) {
    this.m = m;
    this.pF = new Int32Array(m + 1);
    this.pE = new Int32Array(m + 1);
    this.f = new Uint8Array((m + 1) * (m + 1));
    this.b = new Uint8Array((m + 1) * (m + 1));
    this.cF = new Uint8Array(m);
    this.cE = new Uint8Array(m);
  }

  solve(line, len, clues, out) {
    const n = clues.length;
    if (!n) {
      for (let i = 0; i < len; i++) {
        if (line[i] === F) return false;
        out[i] = E;
      }
      return true;
    }
    const { pF, pE, f, b, cF, cE } = this;

    pF[0] = pE[0] = 0;
    for (let i = 0; i < len; i++) {
      pF[i + 1] = pF[i] + (line[i] === F ? 1 : 0);
      pE[i + 1] = pE[i] + (line[i] === E ? 1 : 0);
    }
    const noF = (a, b) => pF[b] - pF[a] === 0;
    const noE = (a, b) => pE[b] - pE[a] === 0;

    // Forward
    for (let i = 0; i <= len; i++) f[i] = noF(0, i) ? 1 : 0;
    for (let k = 1; k <= n; k++) {
      const cl = clues[k - 1];
      const base = k * (len + 1);
      const prev = (k - 1) * (len + 1);
      for (let i = 0; i <= len; i++) f[base + i] = 0;
      for (let end = cl; end <= len; end++) {
        if (line[end - 1] !== E && f[base + end - 1]) f[base + end] = 1;
        const start = end - cl;
        if (noE(start, end) && (k === 1 ? f[start] : (start >= 1 && line[start - 1] !== F && f[prev + start - 1]))) {
          f[base + end] = 1;
        }
      }
    }
    if (!f[n * (len + 1) + len]) return false;

    // Backward
    for (let i = 0; i <= len; i++) b[n * (len + 1) + i] = noF(i, len) ? 1 : 0;
    for (let k = n - 1; k >= 0; k--) {
      const cl = clues[k];
      const base = k * (len + 1);
      const next = (k + 1) * (len + 1);
      for (let i = 0; i <= len; i++) b[base + i] = 0;
      for (let start = len - cl; start >= 0; start--) {
        if (start < len && line[start] !== E && b[base + start + 1]) b[base + start] = 1;
        const end = start + cl;
        if (noE(start, end) && (k === n - 1 ? b[n * (len + 1) + end] : (end < len && line[end] !== F && b[next + end + 1]))) {
          b[base + start] = 1;
        }
      }
    }

    cF.fill(0);
    cE.fill(0);
    for (let k = 0; k < n; k++) {
      const cl = clues[k];
      for (let start = 0; start + cl <= len; start++) {
        if (!noE(start, start + cl)) continue;
        const leftOk = k === 0 ? f[start] : (start >= 1 && line[start - 1] !== F && f[k * (len + 1) + start - 1]);
        if (!leftOk) continue;
        const end = start + cl;
        const rightOk = k === n - 1 ? b[n * (len + 1) + end] : (end < len && line[end] !== F && b[(k + 1) * (len + 1) + end + 1]);
        if (rightOk) {
          for (let i = start; i < end; i++) cF[i] = 1;
        }
      }
    }
    for (let i = 0; i < len; i++) {
      if (line[i] === F) continue;
      for (let k = 0; k <= n; k++) {
        if (f[k * (len + 1) + i] && b[k * (len + 1) + i + 1]) {
          cE[i] = 1;
          break;
        }
      }
    }

    for (let i = 0; i < len; i++) {
      const mustF = cF[i] || line[i] === F;
      const mustE = cE[i] || line[i] === E;
      if (!mustF && !mustE) return false;
      out[i] = mustF && !mustE ? F : !mustF && mustE ? E : U;
    }
    return true;
  }
}

class NonogramSolver {
  constructor(p) {
    this.p = p;
    this.ls = new LineSolver(Math.max(p.W, p.H));
    this.lb = new Int8Array(Math.max(p.W, p.H));
    this.lo = new Int8Array(Math.max(p.W, p.H));
    this.work = 0;
    this.ru = new Int16Array(p.H);
    this.cu = new Int16Array(p.W);
  }

  init(grid) {
    this.ru.fill(0);
    this.cu.fill(0);
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === U) {
        this.ru[Math.floor(i / this.p.W)]++;
        this.cu[i % this.p.W]++;
      }
    }
  }

  match(line, len, clues) {
    let cnt = 0, idx = 0;
    for (let i = 0; i < len; i++) {
      if (line[i] === F) cnt++;
      else if (cnt) {
        if (idx >= clues.length || clues[idx] !== cnt) return false;
        idx++;
        cnt = 0;
      }
    }
    if (cnt) {
      if (idx >= clues.length || clues[idx] !== cnt) return false;
      idx++;
    }
    return idx === clues.length;
  }

  prop(grid) {
    const { p, ls, lb, lo } = this;
    const { W, H, rows, cols } = p;
    const dirtyR = new Uint8Array(H).fill(1);
    const dirtyC = new Uint8Array(W).fill(1);
    const changes = [];

    for (;;) {
      let changed = false;

      for (let r = 0; r < H; r++) {
        if (!dirtyR[r]) continue;
        dirtyR[r] = 0;
        let unk = 0;
        for (let c = 0; c < W; c++) {
          lb[c] = grid[r * W + c];
          if (lb[c] === U) unk++;
        }
        if (!unk) {
          if (!this.match(lb, W, rows[r])) return { st: 'c', ch: changes };
          continue;
        }
        this.work++;
        if (!ls.solve(lb, W, rows[r], lo)) return { st: 'c', ch: changes };
        for (let c = 0; c < W; c++) {
          if (lo[c] !== lb[c]) {
            const pos = r * W + c;
            changes.push([pos, grid[pos]]);
            if (grid[pos] === U) {
              this.ru[r]--;
              this.cu[c]--;
            }
            grid[pos] = lo[c];
            dirtyC[c] = 1;
            changed = true;
          }
        }
      }

      for (let c = 0; c < W; c++) {
        if (!dirtyC[c]) continue;
        dirtyC[c] = 0;
        let unk = 0;
        for (let r = 0; r < H; r++) {
          lb[r] = grid[r * W + c];
          if (lb[r] === U) unk++;
        }
        if (!unk) {
          if (!this.match(lb, H, cols[c])) return { st: 'c', ch: changes };
          continue;
        }
        this.work++;
        if (!ls.solve(lb, H, cols[c], lo)) return { st: 'c', ch: changes };
        for (let r = 0; r < H; r++) {
          if (lo[r] !== lb[r]) {
            const pos = r * W + c;
            changes.push([pos, grid[pos]]);
            if (grid[pos] === U) {
              this.ru[r]--;
              this.cu[c]--;
            }
            grid[pos] = lo[r];
            dirtyR[r] = 1;
            changed = true;
          }
        }
      }

      if (!changed) break;
    }

    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === U) return { st: 's', ch: changes };
    }
    return { st: verify(p, grid) ? 'ok' : 'c', ch: changes };
  }

  undo(grid, changes) {
    for (let i = changes.length - 1; i >= 0; i--) {
      const [pos, old] = changes[i];
      if (old === U && grid[pos] !== U) {
        this.ru[Math.floor(pos / this.p.W)]++;
        this.cu[pos % this.p.W]++;
      }
      grid[pos] = old;
    }
  }

  mcc(grid) {
    const { W, H } = this.p;
    let best = -1, bestScore = Infinity;
    for (let r = 0; r < H; r++) {
      const ru = this.ru[r];
      if (!ru) continue;
      for (let c = 0; c < W; c++) {
        if (grid[r * W + c] !== U) continue;
        const cu = this.cu[c];
        const score = Math.min(ru, cu) * 10000 + ru * cu;
        if (score < bestScore) {
          bestScore = score;
          best = r * W + c;
          if (Math.min(ru, cu) === 1) return best;
        }
      }
    }
    return best;
  }

  rec(grid, limit) {
    if (this.work > limit) return null;
    const res = this.prop(grid);
    if (res.st === 'ok') return grid;
    if (res.st === 'c') {
      this.undo(grid, res.ch);
      return null;
    }
    const cell = this.mcc(grid);
    if (cell < 0) {
      this.undo(grid, res.ch);
      return null;
    }
    const r = Math.floor(cell / this.p.W);
    const c = cell % this.p.W;
    const old = grid[cell];
    this.ru[r]--;
    this.cu[c]--;
    for (const v of [F, E]) {
      grid[cell] = v;
      const found = this.rec(grid, limit);
      if (found) return found;
    }
    grid[cell] = old;
    this.ru[r]++;
    this.cu[c]++;
    this.undo(grid, res.ch);
    return null;
  }

  solve(limit = 5000000) {
    this.work = 0;
    const grid = new Int8Array(this.p.W * this.p.H);
    this.init(grid);
    return this.rec(grid, limit);
  }
}

if (require.main === module) {
  const input = require('fs').readFileSync(0, 'utf8');
  try {
    const p = readPuzzle(input);
    const s = new NonogramSolver(p);
    const g = s.solve();
    if (!g) process.exit(1);
    process.stdout.write(gridText(p, g) + '\n');
  } catch {
    process.exit(1);
  }
}

module.exports = { NonogramSolver, readPuzzle, verify, gridText };
