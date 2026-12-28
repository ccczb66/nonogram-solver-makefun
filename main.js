// Nonogram solver v1.23: Complete deterministic implementation with bounds, line caching, MRV + change-stack backtracking.

function readPuzzle(input) {
  const lines = input.trim().split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("Empty input");
  const [rows, cols] = lines[0].split(/\s+/).map(Number);
  if (!Number.isFinite(rows) || !Number.isFinite(cols) || rows < 0 || cols < 0) {
    throw new Error("Invalid dimensions");
  }
  if (lines.length < 1 + rows + cols) throw new Error("Insufficient clue lines");

  const parseClues = (line) => {
    const parts = line.split(/\s+/).filter(Boolean).map(Number);
    return (parts.length === 1 && parts[0] === 0) ? [] : parts;
  };

  const rowClues = [];
  for (let i = 1; i <= rows; i++) rowClues.push(parseClues(lines[i]));
  const colClues = [];
  for (let i = rows + 1; i <= rows + cols; i++) colClues.push(parseClues(lines[i]));
  return { rows, cols, rowClues, colClues };
}

class NonogramSolver {
  constructor(p, options = {}) {
    this.p = p;
    this.work = 0;
    this.maxWork = options.maxWork || 20000000;
    this.maxCache = options.maxCache || 100000;
    this.grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(null));
    this.lineCache = new Map();
    this.dirtyRows = new Set();
    this.dirtyCols = new Set();
    this.changeStack = [];
    for (let r = 0; r < p.rows; r++) this.dirtyRows.add(r);
    for (let c = 0; c < p.cols; c++) this.dirtyCols.add(c);
  }

  _lineKey(length, clues, known) {
    let s = length + "|" + clues.join(",") + "|";
    for (let i = 0; i < length; i++) {
      s += known[i] === true ? "T" : known[i] === false ? "F" : "N";
    }
    return s;
  }

  _computeBounds(length, clues, known) {
    if (clues.length === 0) return { left: [], right: [], ok: true };
    const sum = clues.reduce((a, b) => a + b, 0);
    const gaps = clues.length - 1;
    if (sum + gaps > length) return { ok: false };

    const left = new Array(clues.length);
    let pos = 0;
    for (let ci = 0; ci < clues.length; ci++) {
      const clue = clues[ci];
      while (pos + clue <= length) {
        let ok = true;
        for (let k = 0; k < clue; k++) if (known[pos + k] === false) { ok = false; break; }
        if (ok && ci < clues.length - 1 && pos + clue < length && known[pos + clue] === true) ok = false;
        if (ok) break;
        pos++;
      }
      if (pos + clue > length) return { ok: false };
      left[ci] = pos;
      pos += clue + 1;
    }

    const right = new Array(clues.length);
    pos = length;
    for (let ci = clues.length - 1; ci >= 0; ci--) {
      const clue = clues[ci];
      pos -= clue;
      while (pos >= 0) {
        let ok = true;
        for (let k = 0; k < clue; k++) if (known[pos + k] === false) { ok = false; break; }
        if (ok && ci > 0 && pos > 0 && known[pos - 1] === true) ok = false;
        if (ok) break;
        pos--;
      }
      if (pos < 0) return { ok: false };
      right[ci] = pos;
      pos -= 1;
    }

    for (let ci = 0; ci < clues.length; ci++) {
      if (left[ci] > right[ci]) return { ok: false };
    }
    return { left, right, ok: true };
  }

  _getForced(length, clues, known) {
    this.work++;
    if (this.work > this.maxWork) throw new Error("Work limit exceeded");
    const key = this._lineKey(length, clues, known);
    if (this.lineCache.has(key)) return this.lineCache.get(key);

    if (this.lineCache.size > this.maxCache) {
      // Partial eviction: drop oldest ~20%
      const toDrop = Math.floor(this.maxCache * 0.2);
      let dropped = 0;
      for (const k of this.lineCache.keys()) {
        this.lineCache.delete(k);
        if (++dropped >= toDrop) break;
      }
    }

    const bounds = this._computeBounds(length, clues, known);
    if (!bounds.ok) {
      this.lineCache.set(key, null);
      return null;
    }

    if (clues.length === 0) {
      const forced = known.map(v => v === true ? null : false); // all false if empty
      for (let i = 0; i < length; i++) if (known[i] === true) {
        this.lineCache.set(key, null);
        return null;
      }
      this.lineCache.set(key, forced);
      return forced;
    }

    // Enumerate valid placements and compute intersection
    const mustFill = Array(length).fill(true);
    const canFill = Array(length).fill(false);
    let found = 0;

    const place = (ci, pos) => {
      if (ci === clues.length) {
        // Check remaining cells are not forced true
        for (let i = pos; i < length; i++) if (known[i] === true) return;
        found++;
        for (let i = 0; i < length; i++) {
          // Track what is always true / sometimes true (simplified via separate arrays later)
        }
        return;
      }
      const clue = clues[ci];
      const minStart = Math.max(bounds.left[ci], pos);
      const maxStart = bounds.right[ci];
      for (let start = minStart; start <= maxStart && start + clue <= length; start++) {
        // Check placement feasible
        let ok = true;
        for (let k = 0; k < clue; k++) if (known[start + k] === false) { ok = false; break; }
        if (!ok) continue;
        if (ci < clues.length - 1 && start + clue < length && known[start + clue] === true) continue;
        // Place and recurse
        place(ci + 1, start + clue + 1);
        if (found > 1 && /* early stop possible */ false) break; // keep simple for correctness
      }
    };

    // Better: collect all valid full lines via recursion and intersect
    const valids = [];
    const rec = (ci, pos, line) => {
      if (ci === clues.length) {
        for (let i = pos; i < length; i++) {
          if (known[i] === true) return;
          line[i] = false;
        }
        valids.push(line.slice());
        return;
      }
      const clue = clues[ci];
      for (let start = Math.max(pos, bounds.left[ci]); start <= bounds.right[ci] && start + clue <= length; start++) {
        let ok = true;
        for (let k = 0; k < clue; k++) if (known[start + k] === false) { ok = false; break; }
        if (!ok) continue;
        if (start > pos) {
          for (let i = pos; i < start; i++) if (known[i] === true) { ok = false; break; }
          if (!ok) continue;
        }
        const newLine = line.slice();
        for (let i = pos; i < start; i++) newLine[i] = false;
        for (let k = 0; k < clue; k++) newLine[start + k] = true;
        rec(ci + 1, start + clue + 1, newLine);
      }
    };
    rec(0, 0, Array(length).fill(null));

    if (valids.length === 0) {
      this.lineCache.set(key, null);
      return null;
    }

    const forced = Array(length).fill(null);
    for (let i = 0; i < length; i++) {
      const first = valids[0][i];
      let same = true;
      for (let v = 1; v < valids.length; v++) {
        if (valids[v][i] !== first) { same = false; break; }
      }
      if (same) forced[i] = first;
    }
    // Respect already known
    for (let i = 0; i < length; i++) {
      if (known[i] !== null && forced[i] !== null && forced[i] !== known[i]) {
        this.lineCache.set(key, null);
        return null;
      }
      if (known[i] !== null) forced[i] = known[i];
    }

    this.lineCache.set(key, forced);
    return forced;
  }

  _applyLine(isRow, idx, forced) {
    if (!forced) return false;
    const p = this.p;
    let changed = false;
    if (isRow) {
      for (let c = 0; c < p.cols; c++) {
        if (forced[c] !== null && this.grid[idx][c] === null) {
          this.grid[idx][c] = forced[c];
          this.changeStack.push([idx, c, null]);
          this.dirtyCols.add(c);
          changed = true;
        }
      }
    } else {
      for (let r = 0; r < p.rows; r++) {
        if (forced[r] !== null && this.grid[r][idx] === null) {
          this.grid[r][idx] = forced[r];
          this.changeStack.push([r, idx, null]);
          this.dirtyRows.add(r);
          changed = true;
        }
      }
    }
    return changed;
  }

  propagate() {
    const p = this.p;
    let guard = 0;
    while ((this.dirtyRows.size > 0 || this.dirtyCols.size > 0) && guard++ < 100000) {
      if (this.dirtyRows.size > 0) {
        const r = this.dirtyRows.values().next().value;
        this.dirtyRows.delete(r);
        const known = this.grid[r].slice();
        const forced = this._getForced(p.cols, p.rowClues[r], known);
        if (forced === null) return false;
        this._applyLine(true, r, forced);
      } else if (this.dirtyCols.size > 0) {
        const c = this.dirtyCols.values().next().value;
        this.dirtyCols.delete(c);
        const known = [];
        for (let r = 0; r < p.rows; r++) known.push(this.grid[r][c]);
        const forced = this._getForced(p.rows, p.colClues[c], known);
        if (forced === null) return false;
        this._applyLine(false, c, forced);
      }
    }
    return true;
  }

  _unknownCount() {
    let n = 0;
    for (let r = 0; r < this.p.rows; r++)
      for (let c = 0; c < this.p.cols; c++)
        if (this.grid[r][c] === null) n++;
    return n;
  }

  _pickMRV() {
    let best = null, bestScore = Infinity;
    for (let r = 0; r < this.p.rows; r++) {
      let rowUnk = 0;
      for (let c = 0; c < this.p.cols; c++) if (this.grid[r][c] === null) rowUnk++;
      for (let c = 0; c < this.p.cols; c++) {
        if (this.grid[r][c] !== null) continue;
        let colUnk = 0;
        for (let rr = 0; rr < this.p.rows; rr++) if (this.grid[rr][c] === null) colUnk++;
        const score = rowUnk + colUnk;
        if (score < bestScore) {
          bestScore = score;
          best = [r, c];
          if (score <= 2) return best;
        }
      }
    }
    return best;
  }

  search() {
    if (this.work > this.maxWork) return null;
    const mark = this.changeStack.length;
    if (!this.propagate()) {
      this._undo(mark);
      return null;
    }
    if (this._unknownCount() === 0) {
      return this.grid.map(row => row.slice());
    }
    const cell = this._pickMRV();
    if (!cell) return null;
    const [r, c] = cell;

    // Try true first
    for (const val of [true, false]) {
      this.grid[r][c] = val;
      this.changeStack.push([r, c, null]);
      this.dirtyRows.add(r);
      this.dirtyCols.add(c);
      const res = this.search();
      if (res) return res;
      this._undo(mark);
    }
    return null;
  }

  _undo(mark) {
    while (this.changeStack.length > mark) {
      const [r, c, prev] = this.changeStack.pop();
      this.grid[r][c] = prev;
    }
    // Dirty sets may over-approximate; safe to leave
  }

  solve() {
    try {
      const result = this.search();
      return result;
    } catch (e) {
      return null;
    }
  }
}

function verify(p, g) {
  if (!g || g.length !== p.rows) return false;
  for (let r = 0; r < p.rows; r++) {
    if (!g[r] || g[r].length !== p.cols) return false;
    const runs = [];
    let cnt = 0;
    for (let c = 0; c < p.cols; c++) {
      if (g[r][c]) cnt++;
      else if (cnt) { runs.push(cnt); cnt = 0; }
    }
    if (cnt) runs.push(cnt);
    if (JSON.stringify(runs) !== JSON.stringify(p.rowClues[r])) return false;
  }
  for (let c = 0; c < p.cols; c++) {
    const runs = [];
    let cnt = 0;
    for (let r = 0; r < p.rows; r++) {
      if (g[r][c]) cnt++;
      else if (cnt) { runs.push(cnt); cnt = 0; }
    }
    if (cnt) runs.push(cnt);
    if (JSON.stringify(runs) !== JSON.stringify(p.colClues[c])) return false;
  }
  return true;
}

function gridText(p, g) {
  if (!g) return "(no solution)";
  return g.map(row => row.map(cell => cell ? "#" : ".").join("")).join("\n");
}

module.exports = { NonogramSolver, readPuzzle, verify, gridText };

if (require.main === module) {
  const fs = require('fs');
  const input = fs.readFileSync(0, 'utf8');
  try {
    const puzzle = readPuzzle(input);
    const solver = new NonogramSolver(puzzle);
    const grid = solver.solve();
    console.log(gridText(puzzle, grid));
    if (grid) console.error('Verified:', verify(puzzle, grid), 'Work:', solver.work);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
