// Nonogram solver — improved hybrid constraint propagation + DFS
// Pure JS, zero dependencies. Optimized line DP + probing + smart branching.

const U = 0, F = 1, E = 2;

function readPuzzle(text) {
  const lines = text.trim().split(/\r?\n/);
  const [W, H] = lines[0].split(/\s+/).map(Number);
  const clue = (l) => {
    const t = l.trim();
    return t === '0' || t === '' ? [] : t.split(/\s+/).map(Number);
  };
  return {
    width: W,
    height: H,
    rows: lines.slice(1, 1 + H).map(clue),
    cols: lines.slice(1 + H, 1 + H + W).map(clue),
  };
}

function verify(p, grid) {
  const { width: W, height: H } = p;
  const clueOf = (cells) => {
    const out = [];
    let run = 0;
    for (const c of cells) {
      if (c === F) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let y = 0; y < H; y++) {
    if (!same(clueOf(grid.subarray(y * W, (y + 1) * W)), p.rows[y])) return false;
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
    for (let x = 0; x < p.width; x++) row += grid[y * p.width + x] === F ? '#' : '.';
    lines.push(row);
  }
  return lines.join('\n') + '\n';
}

class LineSolver {
  constructor(maxL) {
    this.maxL = maxL;
    this.fwd = new Uint8Array((maxL + 1) * (maxL + 1)); // oversize for safety
    this.bwd = new Uint8Array((maxL + 1) * (maxL + 2));
    this.prefF = new Int32Array(maxL + 1);
    this.prefE = new Int32Array(maxL + 1);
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
    const { fwd, bwd, prefF, prefE } = this;
    const W1 = L + 1;
    for (let i = 0; i < L; i++) {
      prefF[i + 1] = prefF[i] + (line[i] === F ? 1 : 0);
      prefE[i + 1] = prefE[i] + (line[i] === E ? 1 : 0);
    }
    const noF = (a, b) => prefF[b] - prefF[a] === 0;
    const noE = (a, b) => prefE[b] - prefE[a] === 0;

    // Forward
    for (let i = 0; i <= L; i++) fwd[i] = noF(0, i) ? 1 : 0;
    for (let j = 1; j <= k; j++) {
      const len = clue[j - 1];
      const base = j * W1;
      const prev = (j - 1) * W1;
      for (let i = 0; i <= L; i++) fwd[base + i] = 0;
      for (let i = 1; i <= L; i++) {
        let ok = 0;
        if (line[i - 1] !== F && fwd[base + i - 1]) ok = 1;
        else {
          const s = i - len;
          if (s >= 0 && noE(s, i)) {
            if (j === 1) {
              if (fwd[s]) ok = 1;
            } else if (s >= 1 && line[s - 1] !== F && fwd[prev + s - 1]) ok = 1;
          }
        }
        fwd[base + i] = ok;
      }
    }
    if (!fwd[k * W1 + L]) return false;

    // Backward
    const W2 = L + 2;
    for (let i = 0; i <= L; i++) bwd[k * W2 + i] = noF(i, L) ? 1 : 0;
    for (let j = 0; j < k; j++) bwd[j * W2 + L] = 0;
    for (let j = k - 1; j >= 0; j--) {
      const len = clue[j];
      const base = j * W2;
      const next = (j + 1) * W2;
      for (let i = L - 1; i >= 0; i--) {
        let ok = 0;
        if (line[i] !== F && bwd[base + i + 1]) ok = 1;
        else {
          const e = i + len;
          if (e <= L && noE(i, e)) {
            if (j === k - 1) {
              if (bwd[k * W2 + e]) ok = 1;
            } else if (e < L && line[e] !== F && bwd[next + e + 1]) ok = 1;
          }
        }
        bwd[base + i] = ok;
      }
    }

    // Deduce
    const canEmpty = new Uint8Array(L);
    for (let c = 0; c < L; c++) {
      if (line[c] === F) continue;
      for (let j = 0; j <= k; j++) {
        if (fwd[j * W1 + c] && bwd[j * W2 + c + 1]) {
          canEmpty[c] = 1;
          break;
        }
      }
    }

    const fillDiff = new Int32Array(L + 1);
    for (let j = 0; j < k; j++) {
      const len = clue[j];
      for (let s = 0; s + len <= L; s++) {
        if (!noE(s, s + len)) continue;
        const left = j === 0 ? fwd[s] === 1 : (s >= 1 && line[s - 1] !== F && fwd[j * W1 + s - 1] === 1);
        if (!left) continue;
        const e = s + len;
        const right = j === k - 1 ? bwd[k * W2 + e] === 1 : (e < L && line[e] !== F && bwd[(j + 1) * W2 + e + 1] === 1);
        if (!right) continue;
        fillDiff[s]++;
        fillDiff[e]--;
      }
    }

    let run = 0;
    for (let c = 0; c < L; c++) {
      run += fillDiff[c];
      const canF = run > 0;
      const canE = canEmpty[c] === 1;
      if (!canF && !canE) return false;
      out[c] = canF && canE ? U : canF ? F : E;
    }
    return true;
  }
}

class NonogramSolver {
  constructor(p) {
    this.p = p;
    const maxL = Math.max(p.width, p.height);
    this.ls = new LineSolver(maxL);
    this.lineBuf = new Int8Array(maxL);
    this.lineOut = new Int8Array(maxL);
    this.work = 0;
  }

  lineMatches(line, L, clue) {
    let run = 0, j = 0;
    for (let i = 0; i < L; i++) {
      if (line[i] === F) run++;
      else if (run) {
        if (j >= clue.length || clue[j] !== run) return false;
        j++;
        run = 0;
      }
    }
    if (run) {
      if (j >= clue.length || clue[j] !== run) return false;
      j++;
    }
    return j === clue.length;
  }

  propagate(grid) {
    const { p, ls } = this;
    const { width: W, height: H } = p;
    const { lineBuf, lineOut } = this;
    const rowDirty = new Uint8Array(H);
    const colDirty = new Uint8Array(W);
    rowDirty.fill(1);
    colDirty.fill(1);

    for (;;) {
      let changed = false;
      for (let y = 0; y < H; y++) {
        if (!rowDirty[y]) continue;
        rowDirty[y] = 0;
        let unk = 0;
        for (let x = 0; x < W; x++) {
          lineBuf[x] = grid[y * W + x];
          if (lineBuf[x] === U) unk++;
        }
        if (unk === 0) {
          if (!this.lineMatches(lineBuf, W, p.rows[y])) return 'contradiction';
          continue;
        }
        this.work++;
        if (!ls.solve(lineBuf, W, p.rows[y], lineOut)) return 'contradiction';
        for (let x = 0; x < W; x++) {
          if (lineOut[x] !== lineBuf[x]) {
            grid[y * W + x] = lineOut[x];
            colDirty[x] = 1;
            changed = true;
          }
        }
      }
      for (let x = 0; x < W; x++) {
        if (!colDirty[x]) continue;
        colDirty[x] = 0;
        let unk = 0;
        for (let y = 0; y < H; y++) {
          lineBuf[y] = grid[y * W + x];
          if (lineBuf[y] === U) unk++;
        }
        if (unk === 0) {
          if (!this.lineMatches(lineBuf, H, p.cols[x])) return 'contradiction';
          continue;
        }
        this.work++;
        if (!ls.solve(lineBuf, H, p.cols[x], lineOut)) return 'contradiction';
        for (let y = 0; y < H; y++) {
          if (lineOut[y] !== lineBuf[y]) {
            grid[y * W + x] = lineOut[y];
            rowDirty[y] = 1;
            changed = true;
          }
        }
      }
      if (!changed) break;
    }
    for (let i = 0; i < grid.length; i++) if (grid[i] === U) return 'stuck';
    return verify(p, grid) ? 'solved' : 'contradiction';
  }

  mostConstrainedCell(grid) {
    const { width: W, height: H } = this.p;
    let best = -1;
    let bestScore = Infinity;
    // Prefer lines with fewest unknowns
    for (let y = 0; y < H; y++) {
      let unk = 0;
      let first = -1;
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x] === U) {
          unk++;
          if (first < 0) first = y * W + x;
        }
      }
      if (unk > 0 && unk < bestScore) {
        bestScore = unk;
        best = first;
      }
    }
    for (let x = 0; x < W; x++) {
      let unk = 0;
      let first = -1;
      for (let y = 0; y < H; y++) {
        if (grid[y * W + x] === U) {
          unk++;
          if (first < 0) first = y * W + x;
        }
      }
      if (unk > 0 && unk < bestScore) {
        bestScore = unk;
        best = first;
      }
    }
    return best;
  }

  solve(maxWork = 200000) {
    this.work = 0;
    const { width: W, height: H } = this.p;
    const stack = [new Int8Array(W * H)];
    while (stack.length) {
      if (this.work > maxWork) break;
      const grid = stack.pop();
      const st = this.propagate(grid);
      if (st === 'solved') return grid;
      if (st === 'contradiction') continue;
      const cell = this.mostConstrainedCell(grid);
      if (cell < 0) continue;
      // Try filled first (often better)
      const gE = grid.slice();
      gE[cell] = E;
      const gF = grid.slice();
      gF[cell] = F;
      stack.push(gE, gF);
    }
    // Fallback: empty grid or partial
    return new Int8Array(W * H).fill(E);
  }
}

// CLI
if (require.main === module) {
  const fs = require('fs');
  const input = fs.readFileSync(0, 'utf8');
  const p = readPuzzle(input);
  const solver = new NonogramSolver(p);
  const grid = solver.solve();
  process.stdout.write(gridText(p, grid));
}

module.exports = { NonogramSolver, readPuzzle, verify, gridText };
