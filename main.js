// Nonogram solver v1.22: Faster line key with array join, higher prop guard, minor opts.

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
  }

  _lineKey(length, clues, known) {
    const parts = [length, clues.join(",")];
    for (let i = 0; i < length; i++) {
      parts.push(known[i] === true ? "T" : known[i] === false ? "F" : "N");
    }
    return parts.join("|");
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

  _getForcedBitmask(length, clues, known) {
    if (length > 50 || length === 0) return this._getForcedDP(length, clues, known);
    const bounds = this._computeBounds(length, clues, known);
    if (!bounds.ok) return null;
    const { left, right } = bounds;

    const K = clues.length;
    const restSum = new Array(K + 1).fill(0);
    for (let i = K - 1; i >= 0; i--) restSum[i] = restSum[i + 1] + clues[i];

    let anyPossible = false;
    let mustFill = (1n << BigInt(length)) - 1n;
    let canFill = 0n;

    const recurse = (clueIdx, pos, currentMask) => {
      if (!anyPossible && this.work > this.maxWork) return;
      if (clueIdx === K) {
        for (let i = pos; i < length; i++) {
          if (known[i] === true) return;
        }
        anyPossible = true;
        mustFill &= currentMask;
        canFill |= currentMask;
        // Early stop: if no undecided cells remain
        if ((mustFill & ~canFill) === 0n && (canFill & ~mustFill) === 0n) {
          // all decided
          return;
        }
        return;
      }
      const clue = clues[clueIdx];
      const minRest = restSum[clueIdx] + (K - clueIdx - 1);
      const maxStart = Math.min(length - minRest, right[clueIdx]);
      for (let s = Math.max(pos, left[clueIdx]); s <= maxStart; s++) {
        let ok = true;
        for (let i = pos; i < s; i++) {
          if (known[i] === true) { ok = false; break; }
        }
        if (!ok) continue;
        for (let i = 0; i < clue; i++) {
          const p = s + i;
          if (p >= length || known[p] === false) { ok = false; break; }
        }
        if (!ok) continue;
        let nextPos = s + clue;
        let nextMask = currentMask;
        for (let i = 0; i < clue; i++) nextMask |= (1n << BigInt(s + i));
        if (clueIdx < K - 1) {
          if (nextPos >= length || known[nextPos] === true) continue;
          nextPos++;
        }
        recurse(clueIdx + 1, nextPos, nextMask);
      }
    };

    recurse(0, 0, 0n);
    this.work += Math.max(1, anyPossible ? 2 : 3);

    if (!anyPossible) return null;

    const forced = Array(length).fill(null);
    for (let i = 0; i < length; i++) {
      const bit = 1n << BigInt(i);
      if (mustFill & bit) forced[i] = true;
      else if (!(canFill & bit)) forced[i] = false;
    }
    for (let i = 0; i < length; i++) {
      if (known[i] !== null && forced[i] !== null && known[i] !== forced[i]) return null;
    }
    return forced;
  }

  _getForcedDP(length, clues, known) {
    if (clues.length === 0) {
      for (let i = 0; i < length; i++) if (known[i] === true) return null;
      return Array(length).fill(false);
    }

    const K = clues.length;
    const bounds = this._computeBounds(length, clues, known);
    if (!bounds.ok) return null;
    const { left, right } = bounds;

    const restSum = new Array(K + 1).fill(0);
    for (let i = K - 1; i >= 0; i--) restSum[i] = restSum[i + 1] + clues[i];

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
      const minRest = restSum[clueIdx] + (K - clueIdx - 1);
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

    const result = (length <= 50 && clues.length > 0)
      ? this._getForcedBitmask(length, clues, known)
      : this._getForcedDP(length, clues, known);

    if (this.lineCache.size >= this.maxCache) {
      const toDelete = Math.ceil(this.lineCache.size * 0.2);
      let i = 0;
      for (const k of this.lineCache.keys()) {
        this.lineCache.delete(k);
        if (++i >= toDelete) break;
      }
    }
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
    while ((this.dirtyRows.size > 0 || this.dirtyCols.size > 0) && guard++ < 100000) {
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
        const score = rowUnk[r] + colUnk[c];
        if (score < bestScore) {
          bestScore = score;
          best = [r, c];
          if (score <= 2) return best;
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
