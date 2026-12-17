#!/usr/bin/env node
// Line-solving + backtracking nonogram solver
// Compatible with make.fun batch mode via MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR

import * as fs from 'node:fs';
import * as path from 'node:path';

function parsePuzzle(text) {
  const lines = text.trim().split('\n').map(l => l.trim());
  const [W, H] = lines[0].split(/\s+/).map(Number);
  const clue = (l) => (l === '0' || l === '') ? [] : l.split(/\s+/).map(Number);
  const rows = lines.slice(1, 1 + H).map(clue);
  const cols = lines.slice(1 + H, 1 + H + W).map(clue);
  return { W, H, rows, cols };
}

function generateLinePossibilities(clues, length) {
  const poss = [];
  function rec(pos, clueIdx, current) {
    if (clueIdx === clues.length) {
      while (current.length < length) current.push(-1);
      poss.push([...current]);
      return;
    }
    const clue = clues[clueIdx];
    const remainingClues = clues.slice(clueIdx + 1);
    const minRemaining = remainingClues.reduce((a, b) => a + b + 1, 0) - (remainingClues.length > 0 ? 1 : 0);
    const maxStart = length - minRemaining - clue;
    for (let start = pos; start <= maxStart; start++) {
      const next = [...current];
      for (let i = current.length; i < start; i++) next.push(-1);
      for (let i = 0; i < clue; i++) next.push(1);
      if (clueIdx < clues.length - 1) next.push(-1);
      rec(next.length, clueIdx + 1, next);
    }
  }
  rec(0, 0, []);
  return poss;
}

function intersectPoss(poss, line) {
  const compatible = poss.filter(p => p.every((v, i) => line[i] === 0 || line[i] === v));
  if (compatible.length === 0) return null;
  const result = new Array(line.length).fill(0);
  for (let i = 0; i < line.length; i++) {
    const first = compatible[0][i];
    if (compatible.every(p => p[i] === first)) result[i] = first;
  }
  return result;
}

function solveNonogram(W, H, rows, cols) {
  const rowPoss = rows.map(c => generateLinePossibilities(c, W));
  const colPoss = cols.map(c => generateLinePossibilities(c, H));

  const grid = Array.from({ length: H }, () => Array(W).fill(0));

  function propagate() {
    let changed = true;
    while (changed) {
      changed = false;
      for (let y = 0; y < H; y++) {
        const inter = intersectPoss(rowPoss[y], grid[y]);
        if (!inter) return false;
        for (let x = 0; x < W; x++) {
          if (grid[y][x] === 0 && inter[x] !== 0) {
            grid[y][x] = inter[x];
            changed = true;
          }
        }
      }
      for (let x = 0; x < W; x++) {
        const col = grid.map(row => row[x]);
        const inter = intersectPoss(colPoss[x], col);
        if (!inter) return false;
        for (let y = 0; y < H; y++) {
          if (grid[y][x] === 0 && inter[y] !== 0) {
            grid[y][x] = inter[y];
            changed = true;
          }
        }
      }
    }
    return true;
  }

  function isComplete() {
    return grid.every(row => row.every(c => c !== 0));
  }

  function findUnknown() {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (grid[y][x] === 0) return [y, x];
    return null;
  }

  function search() {
    if (!propagate()) return false;
    if (isComplete()) return true;
    const unk = findUnknown();
    if (!unk) return true;
    const [y, x] = unk;
    for (const val of [1, -1]) {
      grid[y][x] = val;
      if (search()) return true;
      grid[y][x] = 0;
    }
    return false;
  }

  if (!search()) return null;

  return grid.map(row => row.map(c => c === 1 ? '#' : '.').join('')).join('\n');
}

function processDir(inputDir, outputDir) {
  const entries = fs.readdirSync(inputDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const id = entry.name;
    const puzzlePath = path.join(inputDir, id, 'puzzle.txt');
    if (!fs.existsSync(puzzlePath)) continue;
    const text = fs.readFileSync(puzzlePath, 'utf8');
    const { W, H, rows, cols } = parsePuzzle(text);
    const sol = solveNonogram(W, H, rows, cols);
    const outDir = path.join(outputDir, id);
    fs.mkdirSync(outDir, { recursive: true });
    if (sol) {
      fs.writeFileSync(path.join(outDir, 'solution.txt'), sol + '\n');
    } else {
      fs.writeFileSync(path.join(outDir, 'solution.txt'), Array(H).fill('.'.repeat(W)).join('\n') + '\n');
    }
  }
}

const inputDir = process.env.MAKEFUN_INPUT_DIR;
const outputDir = process.env.MAKEFUN_OUTPUT_DIR;

if (inputDir && outputDir) {
  processDir(inputDir, outputDir);
} else {
  const arg = process.argv[2] || 'puzzle.txt';
  if (fs.existsSync(arg)) {
    const text = fs.readFileSync(arg, 'utf8');
    const { W, H, rows, cols } = parsePuzzle(text);
    const sol = solveNonogram(W, H, rows, cols);
    console.log(sol || 'unsolved');
  }
}
