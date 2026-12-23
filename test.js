const { NonogramSolver, readPuzzle, verify, gridText } = require('./main.js');

const cases = [
  {
    name: 'diamond',
    input: `5 5
1
3
5
3
1
1
3
5
3
1
`
  },
  {
    name: 'empty',
    input: `3 2
0
0
0
0
0
0
`
  },
  {
    name: 'full',
    input: `3 3
3
3
3
3
3
3
`
  },
  {
    name: 'simple',
    input: `4 4
1 1
2
2
1 1
1 1
2
2
1 1
`
  },
  {
    name: 'heart-ish',
    input: `5 5
1 1
1 1
3
1
1
1 1
1 1
3
1
1
`
  },
  {
    name: 'cross',
    input: `5 5
1
1
5
1
1
1
1
5
1
1
`
  },
  {
    name: 'bigger-cross',
    input: `7 7
1
1
1
7
1
1
1
1
1
1
7
1
1
1
`
  },
  {
    name: 'medium-10x10',
    input: `10 10
2 2
1 3
1 1 1
3 1
1 1
2 1
1 2
1 1
2 2
3
2 2
1 3
1 1 1
3 1
1 1
2 1
1 2
1 1
2 2
3
`
  },
  {
    name: 'harder-15x15',
    input: `15 15
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
1 1
`
  },
  {
    name: 'checker-ish-8x8',
    input: `8 8
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
1 1 1 1
`
  }
];

for (const c of cases) {
  try {
    const start = Date.now();
    const p = readPuzzle(c.input);
    const s = new NonogramSolver(p);
    const g = s.solve();
    const ok = g && verify(p, g);
    const ms = Date.now() - start;
    console.log(c.name + ':', ok ? 'PASS' : 'FAIL', `(${ms}ms, work=${s.work})`);
    if (!ok && g) console.log(gridText(p, g));
  } catch (e) {
    console.log(c.name + ': ERROR ' + e.message);
  }
}
console.log('All tests finished');
