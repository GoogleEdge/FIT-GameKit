const fs = require('fs'),
  vm = require('vm'),
  assert = require('node:assert/strict');
const root = 'games/pocket-city/entry/src/main/js/MainAbility/';
function read(path, env = {}) {
  return vm.runInNewContext(
    fs
      .readFileSync(path, 'utf8')
      .replace(/^import .*$/gm, '')
      .replace('export default', 'var api=') + '\n;api',
    env,
  );
}
const g = read(root + 'common/city.js');
const opts = { mode: 0, seed: 123, d: 1, land: 0, events: 0, harm: 1, bonus: 0, goal: 0, name: '晴川' };
const c = g.create(opts);
assert.deepEqual(c.a, g.create(opts).a);
const put = (t, i, j = i) => assert.ok(g.apply(c, g.plan(c, t, i, j)));
put(8, 2077, 2084);
assert(g.undo(c));
assert(!g.undo(c));
assert.equal(c.s.cash, 9500);
put(8, 2077, 2084);
put(30, 2013);
put(35, 2014);
put(12, 2015, 2017);
put(24, 2143, 2144);
g.scan(c);
assert.equal(g.value(c, 2015, 2), 100);
for (let i = 0; i < 10; i++) g.tick(c);
assert(c.s.pop > 0);
assert(!g.undo(c));
put(85, 2078);
g.scan(c);
assert.equal(g.value(c, 2015, 2), 0);
const db = {},
  files = {};
let failure = false;
const vault = read('kit/vault.js', {
  storage: {
    set: (o) => {
      db[o.key] = o.value;
      o.success();
    },
    get: (o) => o.success(db[o.key] || ''),
  },
  file: {
    writeText: (o) => {
      if (failure) return o.fail();
      files[o.uri] = o.text;
      assert(Buffer.byteLength(o.text) < 4096);
      o.success();
    },
    readText: (o) => o.success({ text: files[o.uri] }),
  },
});
vault.save(0, c, assert.ok);
failure = true;
vault.save(0, c, (v) => assert(!v));
failure = false;
vault.load(0, (b) => assert.equal(b.s.day, 10));
g.tick(c);
vault.save(0, c, assert.ok);
files['internal://app/pc0_1_2.txt'] = 'broken';
vault.load(0, (b) => {
  assert(b.recovered);
  assert.equal(b.s.day, 10);
});
for (let i = 0; i < 4; i++) {
  const b = g.create({ ...opts, mode: 2, goal: i, land: i, d: i, events: 3 });
  g.scan(b);
  assert(b.m.cap >= b.s.pop);
  g.tick(b);
  assert(b.s.pop >= 70);
  for (let j = 1; j < 365; j++) g.tick(b);
  assert.equal(b.s.hist.length, 16);
  assert(Number.isFinite(b.s.cash));
  assert(b.s.log.length <= 5);
}
console.log(
  'PASS seed, construction, undo, growth, network split, save failure and recovery, 4 x 365 days',
);
