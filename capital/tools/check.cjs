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
let ui=moduleAt('pages/index/index',{E,vault,setTimeout,clearTimeout})
Object.assign(ui,ui.data)
ui.onInit();ui.choose(1);ui.choose(0);assert.equal(ui.rows[0].label,'金融市场')
ui.choose(0);ui.choose(2);ui.choose(0);ui.choose(0);ui.choose(4);assert.match(ui.hint,/成交/)
ui.choose(2);ui.choose(0);assert.equal(ui.rows.length,1);ui.home();ui.next();ui.choose(4);ui.choose(1);ui.choose(1)
assert.equal(ui.rows[0].label,'金融市场')
console.log('PASS engine, ledger, saves, navigation')
