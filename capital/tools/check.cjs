const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const dir='capital/entry/src/main/js/MainAbility/'
function moduleAt(path,deps={}){
 return vm.runInNewContext(fs.readFileSync(dir+path+'.js','utf8').replace(/^import .*$/gm,'').replace('export default','result='),deps)
}
const disk={}, keys={}
const file={writeText(o){if(file.fail===o.uri)return o.fail();assert(Buffer.byteLength(o.text)<4096);disk[o.uri]=o.text;o.success()},readText(o){if(!disk[o.uri])return o.fail();o.success({text:disk[o.uri]})}}
const storage={get(o){o.success(keys[o.key]||'')},set(o){keys[o.key]=o.value;o.success()}}
const vault=moduleAt('common/vault',{file,storage})
const E=moduleAt('common/engine')
let w=E.world(42,0,1,10000,0)
function save(w,ok=true){let result;vault.save(1,w,x=>result=x);assert.equal(result,ok)}
function load(){let result;vault.load(1,x=>result=x);return result}
save(w)
file.fail='internal://app/c1_1_2'
E.step(w);save(w,false);assert.equal(load().t,0)
file.fail='';save(w);assert.equal(load().t,1)
disk['internal://app/c1_1_2']='bad';assert.equal(load().t,0)
assert(vault.migrate({...w,v:1}))
for(let mode=0;mode<4;mode++){
 let a=E.world(123,mode,mode,10000,mode),b=E.world(123,mode,mode,10000,mode)
 for(let i=0;i<1460;i++){E.step(a);E.step(b)}
 assert.deepEqual(a,b);assert.equal(a.h.length,64);assert.equal(a.a.length,48);assert(Number.isFinite(E.balance(a)))
 save(a);assert.equal(load().rng,a.rng)
}
w=E.world(12,0,1,10000,0)
assert(E.transfer(w,0,1,100));assert(E.loan(w,100,true));assert.equal(E.balance(w),10000)
let o=E.ticket(w,0);o.q=3;w.a[0].left=2;E.submit(w,o);assert.equal(w.orders[0].q,1)
let before=E.balance(w)
E.change(w,0,0);assert.equal(E.balance(w),before);assert.equal(w.pos[0].q,4)
w.orders=[];w.a[0].left=100;E.submit(w,E.exit(w,w.pos[0]));assert.equal(w.pos.length,0)
assert(Math.abs(E.balance(w)-10000-w.real)<.001)
o=E.ticket(w,0);o.l=3;o.iso=1;E.submit(w,o);w.a[0].p*=.4;E.settle(w);assert.equal(w.pos.length,0)
for(let t=0;t<8;t++){
 let u=E.world(2,0,1,10000,0),z=E.ticket(u,0)
 z.type=t;z.trigger=t===3?999:0;z.limit=999;z.ext=0
 E.submit(u,z);assert.equal(u.pos.length,1)
}
let url=''
const router={replace(x){url=x.uri}}
function init(app,path='pages/index/index'){
 const u=moduleAt(path,{$app:app,router,setTimeout,clearTimeout})
 Object.assign(u,u.data);u.onInit();return u
}
function app(){return moduleAt('app',{market:E,storageKit:vault,charts:moduleAt('common/analytics')})}
function launch(a){return init(a,'pages/start/start')}
let A=app(),boot=launch(A)
boot.next();assert.equal(boot.name,'世界 02');boot.start();let ui=init(A)
assert(ui.overview);assert.equal(ui.rows.length,0)
assert(ui.overview);assert.equal(ui.total,'¥10,000');assert(ui.spark.length>0);ui.quotes();ui.choose(2)
assert.equal(url,'pages/desk/desk')
let desk=init(A,url);desk.buy();desk.begin({globalX:40});desk.drag({globalX:100});assert.notEqual(desk.qty,'1 股')
desk.drag({globalX:40});desk.arm({globalX:48});desk.finish({globalX:150});assert.equal(A.bridge().w.pos.length,0)
desk.arm({globalX:48});desk.finish({globalX:280});desk.finish({globalX:280});assert.equal(A.bridge().w.pos.length,1)
ui=init(A);assert.match(ui.hint,/成交/)
ui.assets();ui.choose(0);assert.match(ui.rows[0].label,/EQ10-/);ui.home();ui.hub();ui.next();ui.choose(4);ui.choose(1);assert.equal(url,'pages/start/start');boot=launch(A);assert.equal(boot.primary,'继续游戏');boot.start();ui=init(A)
assert(ui.overview);assert.equal(ui.rows.length,0)
console.log('PASS engine, ledger, saves, navigation')
// Stress every persisted collection, including non-ASCII strings.
w=E.world(918,3,2,100000,0)
for(let i=0;i<4000;i++)E.step(w)
w.sel=18
for(let i=0;i<64;i++)E.step(w)
w.a[18].left=200
for(let i=0;i<16;i++)E.submit(w,E.ticket(w,18))
for(let i=0;i<12;i++){o=E.ticket(w,18);o.type=1;o.limit=.01;E.submit(w,o)}
for(let i=0;i<3;i++)w.bots.push(E.bot(w,18,i))
w.fav=Array.from({length:48},(_,i)=>i)
assert.equal(w.pos.length,16);assert.equal(w.orders.length,12)
save(w)
const restore=load()
assert.equal(JSON.stringify(restore.pos),JSON.stringify(w.pos))
for(let i=0;i<120;i++){E.step(w);E.step(restore)}
assert.equal(E.balance(w),E.balance(restore));assert.equal(w.rng,restore.rng)
console.log('max shard bytes',Math.max(...Object.values(disk).map(s=>Buffer.byteLength(s))))
for(let type=0;type<9;type++){
 const b=E.bot(w,w.sel,type),sim=E.replay(w,b),other=E.replay(w,b)
 const h=JSON.parse(JSON.stringify(w.h));h[32][1]*=2
 for(let j=0;j<32;j+=8){E.chunk(sim,w.h,j);E.chunk(other,h,j)}
 assert.deepEqual(sim,other)
}
for(let k=1;k<=3;k++){
 let u=E.world(99,0,2,10000,0),z=E.ticket(u,18)
 z.k=k;z.end=3;E.submit(u,z);assert.equal(u.pos.length,1)
 for(let i=0;i<3;i++)E.step(u)
 assert.equal(u.pos.length,0);assert(Math.abs(E.balance(u)-10000-u.real)<.001)
}
let cross=E.world(100,0,2,10000,0)
o=E.ticket(cross,18);o.short=1;o.l=5;o.q=10
E.submit(cross,o);cross.a[18].p*=10;E.settle(cross)
assert.equal(cross.pos.length,0)
console.log('PASS 1,000 days, full storage, replay prefix, expiry, cross margin')
// A stop crossed on an intermediate auction must still fire after recovery.
let pathWorld=E.world(521,0,1,10000,0)
o=E.ticket(pathWorld,18);E.submit(pathWorld,o)
let entry=pathWorld.a[18].p,stop=E.exit(pathWorld,pathWorld.pos[0])
stop.type=2;stop.trigger=entry*.99;E.submit(pathWorld,stop)
assert.equal(pathWorld.orders.length,1)
pathWorld.a[18].p=entry*.75;E.step(pathWorld)
pathWorld.a[18].p=entry*1.25;E.step(pathWorld)
assert.equal(pathWorld.pos.length,0);assert(pathWorld.real<0)
for(let mode=0;mode<4;mode++)for(let level=0;level<4;level++){
 const u=E.world(97,mode,level,10000,3)
 for(let j=0;j<30;j++)E.step(u)
 assert(Number.isFinite(E.balance(u)))
}
ui.home();ui.deal();desk=init(A,url);desk.details();ui=init(A);ui.choose(1)
for(let i=0;i<18;i++)ui.advance()
assert(ui.chart&&ui.bars.length===64)
ui.styleChart();assert.equal(ui.styleName,'K 线')
ui.styleChart();assert.equal(ui.styleName,'成交量')
ui.onHide();ui.onShow();ui.onDestroy()
console.log('PASS intermediate stop, 16 setups, chart modes, lifecycle smoke')
for(const type of [1,2,3,4,5,6,7]){
 const u=E.world(91,0,1,10000,0),a=u.a[18],order=E.ticket(u,18)
 order.type=type;order.limit=a.p*.8;order.trigger=a.p*(type===3?.8:1.2)
 E.submit(u,order);assert.equal(u.pos.length,0)
 if(type===4){a.p*=1.6;E.step(u);assert.equal(order.armed,1);assert.equal(u.pos.length,0);a.p*=.25}
 else a.p*=type===1||type===3?.5:1.5
 E.step(u);assert.equal(u.pos.length,1)
}
const split=E.world(82,0,1,10000,0)
for(let k=0;k<4;k++){let t=E.ticket(split,0);t.k=k;E.submit(split,t)}
const prior=E.balance(split);E.change(split,0,0)
assert(Math.abs(prior-E.balance(split))<.001)
E.change(split,0,2);assert.equal(split.pos.length,0)
console.log('PASS deferred triggers, stop-limit activation and split across contracts')
let pair=E.world(79,0,1,10000,0)
pair.c[0].rate=12
let arb=E.bot(pair,18,7);arb.threshold=0;pair.bots.push(arb)
for(let i=0;i<8&&!pair.pos.length;i++)E.step(pair)
assert.equal(pair.pos.length,2)
assert.equal(pair.pos[0].q+pair.pos[1].q,0)
for(let i=0;i<59;i++)E.step(pair)
assert.equal(pair.pos.length,0)
console.log('PASS paired carry entry and exit')
let B=app();boot=launch(B);for(let j=0;j<3&&boot.name!=='世界 03';j++)boot.next();assert.equal(boot.name,'世界 03');boot.options();let fresh=init(B);fresh.choose(0)
assert.equal(fresh.title,'Capital')
fresh.hub();fresh.jump(2);fresh.choose(3);fresh.choose(0);fresh.choose(1)
assert.equal(fresh.rows.length,6)
fresh.up();assert.equal(fresh.title,'功能菜单')
fresh.home();fresh.deal();desk=init(B,url);desk.sell();assert(!desk.order);desk.details();fresh=init(B);fresh.choose(0);fresh.choose(0)
fresh.jump(0);assert.match(fresh.title,/EQ10-/)
console.log('PASS compact navigation, back, preview cancellation')
for(let i=0;i<9;i++){
 const a=app(),u=E.world(42,0,1,10000,0)
 u.pref=[0,0,0,1,1,1,0,0,0]
 E.event(u,i,0);a.bridge({id:1,w:u,backlog:0,n:0,from:'home'})
 const f=init(a,'pages/desk/desk')
 assert(f.flash);assert(Number.isFinite(u.news[0][3]))
 console.log(i,f.headline,f.delta,f.old,f.now)
 f.details();assert.equal(init(a).title,'财经研究')
}
for(let seed=1;seed<=50;seed++){
 const a=app(),u=E.world(seed,0,1,10000,0)
 u.pref=[0,0,0,1,1,1,0,0,0]
 a.bridge({id:1,w:u,backlog:0,n:-1,from:'home'})
 let q=init(a,'pages/desk/desk')
 q.buy();q.more();q.arm({globalX:55});q.finish({globalX:305})
 assert.equal(u.pos[0].q,2)
 q=init(a,'pages/desk/desk')
 q.sell();q.arm({globalX:58});q.finish({globalX:310})
 assert.equal(u.pos[0].q,1)
 q=init(a,'pages/desk/desk')
 for(let i=0;i<64;i++)E.step(u)
 q.bars28();assert(q.bars.length>=3)
 q.bars4();assert(q.bars.length>=10)
 q.bars1();assert.equal(q.bars.length,Math.min(24,u.h.filter((v,i)=>!i||v[5]||v[1]!==u.h[i-1][1]).length))
}
console.log('PASS 50 seeds, spot buy and partial sale, calendar grouping')

require('./responsive.cjs')
