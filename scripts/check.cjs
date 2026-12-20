const fs = require('fs'),
  vm = require('vm'),
  assert = require('node:assert/strict');
const root = 'games/pocket-city/entry/src/main/js/MainAbility/';
function read(path, env = {}) {
  return vm.runInNewContext(
    '(function(){'+fs
      .readFileSync(path, 'utf8')
      .replace(/^import .*$/gm, '')
      .replace('export default', 'var api=') + '\n;return api})()',
    env,
  );
}
const grid = read('kit/grid.js');
const g = read(root + 'common/city.js', { grid, setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},clearTimeout:id=>timers.delete(id) });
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
  grid,
  storage: {
    delete:o=>{delete db[o.key];o.success()},
    set: (o) => {
      db[o.key] = o.value;
      o.success();
    },
    get: (o) => o.success(db[o.key] || ''),
  },
  file: {
    delete:o=>{delete files[o.uri];o.success()},
    writeText: (o) => {
      if (failure===true||o.uri.endsWith(failure))return o.fail();
      files[o.uri] = o.text;
      assert(Buffer.byteLength(o.text) < 4096);
      o.success();
    },
    readText: (o) => o.uri in files? o.success({ text: files[o.uri] }):o.fail(),
  },
});
vault.save(0, c, assert.ok);
for (let chunk=0;chunk<4;chunk++) {
 let ref=''
 for(let i=chunk*1024;i<(chunk+1)*1024;i++){
  const v=grid.get(c.a,i)%1000
  ref+=String.fromCharCode(33+Math.floor(v/32),33+v%32)
 }
 assert.equal(files['internal://app/pc0_0_'+chunk+'.txt'],ref)
}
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
// Interruption after two successful writes must never select the uncommitted bank.
const old=g.create(opts)
old.s.v=1
delete old.s.hist
delete old.s.log
vault.save(1,old,assert.ok)
old.s.day=99
failure='_2.txt'
vault.save(1,old,x=>assert.equal(x,false))
failure=false
vault.load(1,b=>{
 assert.equal(b.s.day,0)
 assert.equal(b.s.v,2)
 assert.equal(b.s.hist.length,0)
 for(let i=0;i<4096;i++)assert.equal(grid.get(b.a,i),grid.get(old.a,i))
})
const fresh=g.create(opts)
g.scan(fresh)
assert.equal(fresh.blocks.length,0)
const road=g.plan(fresh,8,2078,2082)
assert(g.apply(fresh,road))
assert(!g.apply(fresh,road))
assert(!g.step(fresh,128))
assert(!g.undo(fresh))
while(!g.step(fresh,128)){}
g.scan(fresh)
assert.equal(fresh.blocks.length,2)
assert(g.undo(fresh))
g.scan(fresh)
assert.equal(fresh.blocks.length,0)
assert(g.plan(fresh,8,-1,2).err)
assert(g.plan(fresh,12,0,4095).err)
for(let mode=0;mode<4;mode++){
 for(let d=0;d<4;d++){
  const b=g.create({...opts,mode,d,land:d,goal:d})
  const sliced=g.create({...opts,mode,d,land:d,goal:d},true);while(!g.terrain(sliced,8)){};assert.deepEqual(sliced,b)
  g.scan(b)
  assert.equal(g.unlock(b.s,84),mode!==1)
  if(mode===3)assert.equal(g.plan(b,84,2080,2080).cost,0)
 }
}
const dense=g.create({...opts,mode:3,harm:2,events:2})
for(let i=0;i<4096;i++){
 const x=i%64,y=Math.floor(i/64)
 grid.set(dense.a,i,x===0||y%3===1?9:x<=3?34:x<=6?39:x%9===0?40+x%35:x%4===0?28:x%5===0?22:17)
}
let batches=1
while(!g.step(dense,512))batches++
assert(batches>16)
g.scan(dense)
const cap=dense.m.cap
assert(cap>10000)
dense.s.budget[0]=25
g.scan(dense)
assert(dense.m.cap>0&&dense.m.cap<cap)
dense.s.budget[0]=100
g.scan(dense)
for(let i=0;i<730;i++){
 g.tick(dense)
 assert(Number.isFinite(dense.s.cash)&&dense.s.pop>=0)
 assert(dense.s.hist.length<=16&&dense.s.log.length<=5)
}
vault.save(2,dense,assert.ok)
vault.load(2,b=>{
 assert.equal(b.s.day,730)
 for(let i=0;i<4096;i++)assert.equal(grid.get(dense.a,i)%1000,grid.get(b.a,i))
})
console.log('PASS interrupted writes, migration, chunk compaction, 16 combinations, dense city 730 days, batches',batches)
// A virtual clock lets the actual page lifecycle run without waiting twelve minutes.
for(let n=0;n<3;n++)vault.remove(n,assert.ok)
let now=Date.now(),seq=0
const timers=new Map()
function flush(){
 for(let i=0;i<100;i++){
  let t=Array.from(timers).find(x=>x[1].ms<100)
  if(!t)return
  timers.delete(t[0]);t[1].fn()
 }
 assert.fail('sliced work did not finish')
}
const page=read(root+'pages/index/index.js',{storage:{get:o=>o.success(db[o.key]||''),set:o=>{db[o.key]=o.value;o.success()}},$app:{engine:()=>g,saves:()=>vault},device:{getInfo:function(){}},Date:{now:()=>now},
 setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},
 clearTimeout:id=>timers.delete(id)})
Object.assign(page,page.data)
page.onInit();page.onShow()
page.cue('new');assert(page.pics.some(b=>b.alpha<1));flush();assert(page.pics.every(b=>b.alpha===1))
function has(action){return page.pics.concat(page.labels).some(b=>b.a===action)}
assert(has('new')&&!has('continue')&&!has('cities'))
page.press('prefs');assert(!page.rows.some(t=>/城市/.test(t)))
for (const i of [2,0,1]) {
 page.press('r'+i);assert.equal(db['pc.quality'],String(i));assert(page.title.includes(['省电','均衡','高清'][i]))
 assert(page.labels.some(b=>b.a==='r'+i&&b.t==='已选'))
}
page.back()
page.press('help');page.back()
const realSave=vault.save;let finishWrite
vault.save=(slot,city,done)=>{finishWrite=()=>realSave(slot,city,done)}
page.press('new');page.press('next')
const originalSeed=page.rows[0]
page.choose(0);page.press('d5');page.back();assert.equal(page.rows[0],originalSeed)
page.choose(0);for (const a of ['d9','d10','d1','d0','d2','d4','d3','d12'])page.press(a)
assert.equal(page.rows[0],'种子 · 1024')
page.back();page.press('new');page.choose(0);assert(!page.map);page.onHide();assert(!timers.size);page.onShow();flush()
assert(page.map);page.press('b0');page.press('b2');assert.match(page.hint,/保存中/);vault.save=realSave;finishWrite();assert.equal(page.title,'市政大厅');page.back();flush()
assert(page.map)
const mounted=page.tiles;page.press('b0');assert.strictEqual(page.tiles,mounted);assert(page.rise>0);flush();assert.equal(page.rise,0);page.back();assert.strictEqual(page.tiles,mounted)
page.press('b0');page.press('g2');page.hold('c30');now+=500
page.back();page.press('g8')
assert(page.labels.some(l=>l.t==='风机'))
page.back();page.back()
page.press('b0');page.press('g0');page.press('c8')
page.tap(24);page.tap(31);assert.match(page.hint,/花费 96/)
page.press('b0');flush();assert.match(page.title,/9404/)
assert.equal(page.tiles.length,48)
for (const b of page.tiles) assert(fs.existsSync(root+b.src.slice(1)))
const beforeSelect=page.tiles;page.tap(27)
page.tap(28)
assert.strictEqual(beforeSelect,page.tiles);assert(!page.tiles[27].edge)
assert(page.tiles[28].edge>0 && page.tiles[28].src.startsWith('/common/t/c'))
assert.match(page.hint,/道路/)
page.press('b1');page.press('t0');flush();assert.match(page.title,/9500/)
page.press('stats');page.back();assert(page.map)
page.press('b1');page.press('t4');page.back();assert(has('t5'));page.press('t5')
assert.match(page.hint,/街区/);assert.equal(page.tiles.length,0);assert.equal(page.cells.length,64)
page.tap(36);assert(!has('t5'));assert.equal(page.cells.length,0);assert.equal(page.tiles.length,48)
page.home();page.press('admin');assert(page.rows.includes('立即保存'));assert(!has('admin'))
page.choose(3);page.choose(0);assert(page.rows.includes('城市改名'));page.choose(4);page.choose(1);page.back();page.back();page.back()
page.onHide()
assert.equal(timers.size,0)
now+=86400000
page.onShow();flush()
assert(page.badge.startsWith('D12 '))
page.onHide();page.onShow();flush()
assert(page.badge.startsWith('D12 '))
const oldPics=page.pics
page.speed();assert(page.badge.includes('1×'))
now+=4000
let run=Array.from(timers).find(x=>x[1].ms>=100);assert(run)
timers.delete(run[0]);run[1].fn()
assert(page.badge.startsWith('D13 '));
const nightTiles=page.tiles
now+=4000;run=Array.from(timers).find(x=>x[1].ms>=100);timers.delete(run[0]);run[1].fn()
assert(page.badge.startsWith('D14 '));assert.strictEqual(page.tiles,nightTiles);assert.strictEqual(page.pics,oldPics)
page.speed();assert(page.badge.includes('停'));assert(!timers.size)
page.speed();page.press('b2');assert.equal(page.title,'市政大厅');page.back();page.speed()
page.home();page.press('admin');page.choose(1)
page.choose(3);page.choose(4);page.choose(0)
assert.equal(db['pc.slot.0'].substring(1),'揭东')
page.choose(2);page.choose(0)
assert.equal(db['pc.slot.1'].substring(1),'揭东')
page.home();page.press('admin');page.choose(3);page.choose(1)
assert(!db['pc.slot.0']&&db['pc.slot.1'])
page.press('cities');assert.equal(page.rows.length,1);page.choose(0);flush()
assert(page.map)
page.home();page.press('admin');page.choose(2);assert.equal(page.rows.length,2)
page.choose(0);page.home();page.press('admin');page.choose(2);assert.equal(page.rows.length,1)
page.choose(0);page.home();page.press('admin');page.press('exit')
assert(!has('new')&&has('cities'));page.press('cities');assert.equal(page.rows.length,3)
page.back();page.press('continue');flush();assert(page.map)
page.start({globalX:220,globalY:120});page.move({globalX:168,globalY:120});assert.notEqual(page.gx,0);page.end({globalX:146,globalY:120});assert(g.coasting());flush();assert(!g.coasting());assert.equal(page.gx,0);assert.equal(page.panY,0)
page.onHide();page.onDestroy()
assert(!page.pics.length&&!page.labels.length)
assert.equal(timers.size,0)
console.log('PASS pause/resume, 12-day cap, rename, copy, delete, reopen, timer cleanup')
// A saturated city must yield even when the host clock stays fixed.
let work=g.scanJob(dense), slices=0
while(work){work=work();slices++;assert(slices<200)}
assert(slices>=32)
let days=0
work=g.dayJob(dense)
while(work){work=work();days++;assert(days<300)}
assert(days>=10)
console.log('PASS persistent grid, gesture settle, sliced census and growth',slices,days)
