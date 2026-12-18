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
  }
];

for (const c of cases) {
  try {
    const p = readPuzzle(c.input);
    const s = new NonogramSolver(p);
    const g = s.solve();
    const ok = verify(p, g);
    console.log(c.name + ':', ok ? 'PASS' : 'FAIL');
  } catch (e) {
    console.log(c.name + ': ERROR ' + e.message);
  }
}
console.log('All tests finished');
