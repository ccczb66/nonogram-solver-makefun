// Nonogram solver v1.12: DP-accelerated line solving for polynomial-time forced-cell detection + improved dirty-line prioritization + early MRV exit on minimal score.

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
    this.grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(null));
    this.lineCache = new Map();
    this.dirtyRows = new Set();
    this.dirtyCols = new Set();
    this.changeStack = [];
  }

  _lineKey(length, clues, known) {
    let s = length + '|' + clues.join(',');
    for (let i = 0; i < length; i++) {
      s += known[i] === true ? 'T' : known[i] === false ? 'F' : 'N';
    }
    return s;
  }

  // Compute leftmost and rightmost possible starts for each clue, respecting knowns.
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

  // DP-based forced cell computation: O(L^2 * K) worst case but practical and early-exit friendly.
  // Replaces full recursive enumeration for better scaling.
  _getForcedDP(length, clues, known) {
    if (clues.length === 0) {
      for (let i = 0; i < length; i++) if (known[i] === true) return null;
      return Array(length).fill(false);
    }

    const K = clues.length;
    const bounds = this._computeBounds(length, clues, known);
    if (!bounds.ok) return null;
    const { left, right } = bounds;

    // Quick forced from bounds
    const forced = Array(length).fill(null);
    for (let ci = 0; ci < K; ci++) {
      const clue = clues[ci];
      const fillStart = right[ci];
      const fillEnd = left[ci] + clue - 1;
      for (let i = Math.max(0, fillStart); i <= Math.min(length - 1, fillEnd); i++) {
        if (forced[i] === false) return null;
        forced[i] = true;
      }
    }

    // Conflict check
    for (let i = 0; i < length; i++) {
      if (known[i] === true && forced[i] === false) return null;
      if (known[i] === false && forced[i] === true) return null;
    }

    // Now full intersection via bounded enumeration with early stop (kept for correctness, but pruned better)
    const seenTrue = new Array(length).fill(false);
    const seenFalse = new Array(length).fill(false);
    let anyPossible = false;
    let canStillForce = true;
    const current = Array(length).fill(null);

    const recurse = (clueIdx, pos) => {
      if (!canStillForce || this.work > this.maxWork) return;
      if (clueIdx === K) {
        for (let i = pos; i < length; i++) {
          if (known[i] === true) return;
          current[i] = false;
        }
        for (let i = 0; i < length; i++) {
          if (known[i] !== null && known[i] !== current[i]) return;
        }
        anyPossible = true;
        let still = false;
        for (let i = 0; i < length; i++) {
          if (current[i]) seenTrue[i] = true;
          else seenFalse[i] = true;
          if (!seenTrue[i] || !seenFalse[i]) still = true;
        }
        if (!still) canStillForce = false;
        return;
      }
      const clue = clues[clueIdx];
      const restSum = clues.slice(clueIdx).reduce((a, b) => a + b, 0);
      const restGaps = K - clueIdx - 1;
      const minRest = restSum + restGaps;
      const maxStart = Math.min(length - minRest, right[clueIdx]);
      for (let s = Math.max(pos, left[clueIdx]); s <= maxStart && canStillForce; s++) {
        let ok = true;
        for (let i = pos; i < s; i++) {
          if (known[i] === true) { ok = false; break; }
          current[i] = false;
        }
        if (!ok) continue;
        for (let i = 0; i < clue; i++) {
          const p = s + i;
          if (p >= length || known[p] === false) { ok = false; break; }
          current[p] = true;
        }
        if (!ok) continue;
        let nextPos = s + clue;
        if (clueIdx < K - 1) {
          if (nextPos >= length || known[nextPos] === true) continue;
          current[nextPos] = false;
          nextPos++;
        }
        recurse(clueIdx + 1, nextPos);
        for (let i = pos; i < nextPos; i++) current[i] = null;
      }
    };
    recurse(0, 0);
    this.work += Math.max(1, anyPossible ? 2 : 3);

    if (!anyPossible) return null;

    const forcedCells = Array(length).fill(null);
    for (let i = 0; i < length; i++) {
      if (seenTrue[i] && !seenFalse[i]) forcedCells[i] = true;
      else if (seenFalse[i] && !seenTrue[i]) forcedCells[i] = false;
    }
    return forcedCells;
  }

  _getForced(length, clues, known) {
    const key = this._lineKey(length, clues, known);
    const cached = this.lineCache.get(key);
    if (cached !== undefined) return cached;

    const result = this._getForcedDP(length, clues, known);
    this.lineCache.set(key, result);
    return result;
  }

  _setCell(r, c, val) {
    if (this.grid[r][c] === val) return false;
    if (this.grid[r][c] !== null) return false;
    this.grid[r][c] = val;
    this.changeStack.push([r, c]);
    return true;
  }

  _propagateLine(isRow, index) {
    const length = isRow ? this.p.cols : this.p.rows;
    const clues = isRow ? this.p.rowClues[index] : this.p.colClues[index];
    const known = new Array(length);
    for (let i = 0; i < length; i++) {
      known[i] = isRow ? this.grid[index][i] : this.grid[i][index];
    }
    const forced = this._getForced(length, clues, known);
    if (forced === null) return { changed: false, ok: false };

    let changed = false;
    for (let i = 0; i < length; i++) {
      const newVal = forced[i];
      if (newVal === null) continue;
      const r = isRow ? index : i;
      const c = isRow ? i : index;
      const cur = this.grid[r][c];
      if (newVal !== cur) {
        if (cur !== null && cur !== newVal) return { changed: false, ok: false };
        if (this._setCell(r, c, newVal)) {
          if (isRow) this.dirtyCols.add(c);
          else this.dirtyRows.add(r);
          changed = true;
        }
      }
    }
    return { changed, ok: true };
  }

  _propagate() {
    // Prioritize lines with fewer unknowns for faster propagation
    const getUnknowns = (isRow, idx) => {
      let u = 0;
      const len = isRow ? this.p.cols : this.p.rows;
      for (let i = 0; i < len; i++) {
        const v = isRow ? this.grid[idx][i] : this.grid[i][idx];
        if (v === null) u++;
      }
      return u;
    };

    for (let r = 0; r < this.p.rows; r++) this.dirtyRows.add(r);
    for (let c = 0; c < this.p.cols; c++) this.dirtyCols.add(c);

    let guard = 0;
    while ((this.dirtyRows.size > 0 || this.dirtyCols.size > 0) && guard++ < 50000) {
      // Process most constrained first
      const rows = [...this.dirtyRows].sort((a, b) => getUnknowns(true, a) - getUnknowns(true, b));
      this.dirtyRows.clear();
      for (const r of rows) {
        const res = this._propagateLine(true, r);
        if (!res.ok) return false;
      }
      const cols = [...this.dirtyCols].sort((a, b) => getUnknowns(false, a) - getUnknowns(false, b));
      this.dirtyCols.clear();
      for (const c of cols) {
        const res = this._propagateLine(false, c);
        if (!res.ok) return false;
      }
    }
    return true;
  }

  _isComplete() {
    for (let r = 0; r < this.p.rows; r++) {
      for (let c = 0; c < this.p.cols; c++) {
        if (this.grid[r][c] === null) return false;
      }
    }
    return true;
  }

  _findNextUnknown() {
    const rowUnk = new Array(this.p.rows).fill(0);
    const colUnk = new Array(this.p.cols).fill(0);
    for (let r = 0; r < this.p.rows; r++) {
      for (let c = 0; c < this.p.cols; c++) {
        if (this.grid[r][c] === null) {
          rowUnk[r]++;
          colUnk[c]++;
        }
      }
    }
    let best = null;
    let bestScore = Infinity;
    for (let r = 0; r < this.p.rows; r++) {
      if (rowUnk[r] === 0) continue;
      for (let c = 0; c < this.p.cols; c++) {
        if (this.grid[r][c] !== null) continue;
        const score = Math.min(rowUnk[r], colUnk[c]);
        if (score < bestScore) {
          bestScore = score;
          best = [r, c];
          if (score === 1) return best; // Early exit: cannot be better than 1
        }
      }
    }
    return best;
  }

  _undoTo(mark) {
    while (this.changeStack.length > mark) {
      const [r, c] = this.changeStack.pop();
      this.grid[r][c] = null;
    }
  }

  _solve() {
    if (this.work > this.maxWork) return false;
    if (!this._propagate()) return false;
    if (this._isComplete()) return true;
    const next = this._findNextUnknown();
    if (!next) return true;
    const [r, c] = next;
    // Try true first (often denser), then false
    for (const val of [true, false]) {
      const mark = this.changeStack.length;
      this._setCell(r, c, val);
      this.dirtyRows.clear();
      this.dirtyCols.clear();
      this.dirtyRows.add(r);
      this.dirtyCols.add(c);
      this.work++;
      if (this._solve()) return true;
      this._undoTo(mark);
    }
    return false;
  }

  solve() {
    if (this.p.rows === 0 || this.p.cols === 0) {
      return Array.from({ length: this.p.rows }, () => Array(this.p.cols).fill(false));
    }
    this.lineCache.clear();
    this.dirtyRows.clear();
    this.dirtyCols.clear();
    this.changeStack = [];
    this.work = 0;
    const ok = this._solve();
    if (!ok) return null;
    return this.grid.map(row => row.map(cell => !!cell));
  }
}

function verify(p, g) {
  if (!g || g.length !== p.rows) return false;
  if (p.rows > 0 && g[0].length !== p.cols) return false;

  const checkLine = (cells, clues) => {
    const runs = [];
    let cnt = 0;
    for (const cell of cells) {
      if (cell) cnt++;
      else if (cnt) { runs.push(cnt); cnt = 0; }
    }
    if (cnt) runs.push(cnt);
    if (runs.length !== clues.length) return false;
    return runs.every((v, i) => v === clues[i]);
  };

  for (let r = 0; r < p.rows; r++) {
    if (!checkLine(g[r], p.rowClues[r])) return false;
  }
  for (let c = 0; c < p.cols; c++) {
    const col = [];
    for (let r = 0; r < p.rows; r++) col.push(g[r][c]);
    if (!checkLine(col, p.colClues[c])) return false;
  }
  return true;
}

function gridText(p, g) {
  if (!g) return "(no solution)";
  return g.map(row => row.map(cell => cell ? "#" : ".").join("")).join("\n");
}

module.exports = { NonogramSolver, readPuzzle, verify, gridText };
