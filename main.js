// Nonogram solver v1.6: optimized backtracking with change-stack undo + improved line solver pruning and heuristic.
// Tracks all cell assignments for efficient undo. Improved MRV using min(rowUnk, colUnk) for better search order.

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
    this.maxWork = options.maxWork || 1000000;
    this.grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(null));
    this.lineCache = new Map();
    this.dirtyRows = new Set();
    this.dirtyCols = new Set();
    this.changeStack = [];
  }

  _lineKey(length, clues, known) {
    // Faster key: avoid map if possible
    let knownStr = '';
    for (let i = 0; i < length; i++) {
      knownStr += known[i] === true ? 'T' : known[i] === false ? 'F' : 'N';
    }
    return length + '|' + clues.join(',') + '|' + knownStr;
  }

  _possibleLines(length, clues, known) {
    const key = this._lineKey(length, clues, known);
    if (this.lineCache.has(key)) return this.lineCache.get(key);

    const results = [];
    if (clues.length === 0) {
      for (let i = 0; i < length; i++) if (known[i] === true) {
        this.lineCache.set(key, null);
        return null;
      }
      const empty = [Array(length).fill(false)];
      this.lineCache.set(key, empty);
      return empty;
    }

    const current = Array(length).fill(null);
    const recurse = (clueIdx, pos) => {
      if (this.work > this.maxWork) return; // early abort if too much work
      if (clueIdx === clues.length) {
        for (let i = pos; i < length; i++) {
          if (known[i] === true) return;
          current[i] = false;
        }
        for (let i = 0; i < length; i++) {
          if (known[i] !== null && known[i] !== current[i]) return;
        }
        results.push(current.slice());
        for (let i = pos; i < length; i++) current[i] = null;
        return;
      }
      const clue = clues[clueIdx];
      const minRest = clues.slice(clueIdx).reduce((a, b) => a + b, 0) + (clues.length - clueIdx - 1);
      for (let s = pos; s <= length - minRest; s++) {
        let ok = true;
        for (let i = pos; i < s; i++) {
          if (known[i] === true) { ok = false; break; }
          current[i] = false;
        }
        if (!ok) {
          for (let i = pos; i < s; i++) current[i] = null;
          continue;
        }
        for (let i = 0; i < clue; i++) {
          const p = s + i;
          if (p >= length || known[p] === false) { ok = false; break; }
          current[p] = true;
        }
        if (!ok) {
          for (let i = pos; i < s + clue; i++) current[i] = null;
          continue;
        }
        let nextPos = s + clue;
        if (clueIdx < clues.length - 1) {
          if (nextPos >= length || known[nextPos] === true) {
            for (let i = pos; i <= s + clue; i++) if (i < length) current[i] = null;
            continue;
          }
          current[nextPos] = false;
          nextPos++;
        }
        recurse(clueIdx + 1, nextPos);
        for (let i = pos; i < nextPos; i++) current[i] = null;
      }
    };

    recurse(0, 0);
    this.work += Math.max(1, results.length);
    const final = results.length > 0 ? results : null;
    this.lineCache.set(key, final);
    return final;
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
    const known = [];
    for (let i = 0; i < length; i++) {
      known.push(isRow ? this.grid[index][i] : this.grid[i][index]);
    }
    const possibles = this._possibleLines(length, clues, known);
    if (possibles === null) return { changed: false, ok: false };

    let changed = false;
    for (let i = 0; i < length; i++) {
      let allT = true, allF = true;
      for (const poss of possibles) {
        if (!poss[i]) allT = false;
        if (poss[i]) allF = false;
        if (!allT && !allF) break;
      }
      const newVal = allT ? true : allF ? false : null;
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
    for (let r = 0; r < this.p.rows; r++) this.dirtyRows.add(r);
    for (let c = 0; c < this.p.cols; c++) this.dirtyCols.add(c);

    let guard = 0;
    while ((this.dirtyRows.size > 0 || this.dirtyCols.size > 0) && guard++ < 5000) {
      const rows = [...this.dirtyRows];
      this.dirtyRows.clear();
      for (const r of rows) {
        const res = this._propagateLine(true, r);
        if (!res.ok) return false;
      }
      const cols = [...this.dirtyCols];
      this.dirtyCols.clear();
      for (const c of cols) {
        const res = this._propagateLine(false, c);
        if (!res.ok) return false;
      }
    }
    return true;
  }

  _isComplete() {
    for (const row of this.grid) for (const cell of row) if (cell === null) return false;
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
        // Improved heuristic: prefer cells in the most constrained lines (min of unknowns)
        const score = Math.min(rowUnk[r], colUnk[c]);
        if (score < bestScore) {
          bestScore = score;
          best = [r, c];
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
