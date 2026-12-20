const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const dir='capital/entry/src/main/js/MainAbility/'
function mod(name,env={}){
 return vm.runInNewContext(fs.readFileSync(dir+name+'.js','utf8').replace(/^import .*$/gm,'').replace('export default','result='),{setTimeout,clearTimeout,...env})
}
const disk={},keys={},pending=[]
const file={writeText(o){pending.push(()=>{disk[o.uri]=o.text;o.success()})},readText(o){o.success({text:disk[o.uri]})}}
const storage={get(o){o.success(keys[o.key]||'')},set(o){keys[o.key]=o.value;o.success()}}
const vault=mod('common/vault',{file,storage}),engine=mod('common/engine')
const a=mod('app',{market:engine,charts:mod('common/analytics'),storageKit:vault})
let uri=''
function open(launch,id){
 a.bridge({launch,id});uri=''
 const ui=mod('pages/index/index',{$app:a,router:{replace(o){uri=o.uri}}})
 Object.assign(ui,ui.data);ui.onInit();ui.onShow()
 if(launch==='new')ui.jump(1)
 assert(ui.overview)
 return ui
}
function drain(){let n=0;while(pending.length){pending.shift()();n++;assert(n<100)}return n}
let blocked=0
for(const [name,id] of [['quick',1],['new',2],['load',1]]){
 let ui=open(name,id),wait=pending.length
 let results=[]
 for(const [button,title] of [['quotes','金融市场'],['assets','我的组合'],['hub','功能菜单'],['clock','交易日历'],['news','财经研究']]){
  ui[button]();if(ui.title!==title){blocked++;results.push(button)}ui.home()
 }
 ui.deal();if(uri!=='pages/desk/desk'){blocked++;results.push('deal')}
 console.log(name,'pending',wait,'blocked',results,'writes',drain())
}
assert.equal(blocked,0)
function read(id){let saved;vault.load(id,x=>saved=x);return saved}
let world=engine.world(91,0,1,10000,0)
vault.save(3,world,ok=>assert(ok),true)
pending.shift()()
engine.submit(world,engine.ticket(world,0))
engine.step(world)
assert.equal(drain(),18)
let frozen=read(3)
assert.equal(frozen.t,0);assert.equal(frozen.pos.length,0)
assert.equal(engine.balance(frozen),10000)
vault.save(3,world,ok=>assert(ok),true)
for(let i=0;i<30;i++){
 engine.step(world)
 vault.save(3,world,ok=>assert(ok),true)
 assert.equal(pending.length,1)
}
assert.equal(drain(),38)
assert.equal(read(3).t,world.t)
assert.equal(read(3).rng,world.rng)
let x=open('quick',2)
x.hub();x.jump(1);uri='';x.choose(0)
assert.equal(uri,'');drain();assert.equal(uri,'pages/start/start')
console.log('PASS stalled writes, frozen state, bounded saves, exit barrier')
for(const perf of [0,1,2]){
 const w=engine.world(4242,0,1,10000,0), timers=new Map()
 w.pref=[0,0,0,perf,8,0,0,0,0]
 const expected=JSON.parse(JSON.stringify(w))
 a.bridge({w,id:3,t:w.t,backlog:0,from:'home',dest:'time',offset:0,fav:0})
 const ui=mod('pages/index/index',{$app:a,setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)}})
 Object.assign(ui,ui.data);ui.onInit();ui.onShow();ui.jump(1)
 for(let i=0;i<8;i+=perf?2:1){
  const fn=timers.keys().next().value
  assert(timers.delete(fn));fn()
  engine.step(expected);if(perf)engine.step(expected)
  if(w.t===8)expected.stamp=w.stamp
  assert.equal(JSON.stringify(w)===JSON.stringify(expected),true)
 }
 ui.clock();assert.equal(timers.size,0);assert.equal(w.t,8);drain()
}
console.log('PASS all performance tiers, 8x chronology and pause')

delete keys.capital3
assert.equal(read(3).t,8)
const write=file.writeText
file.writeText=o=>{disk[o.uri]='truncated';o.success()}
let failed=false
vault.save(3,world,ok=>{failed=!ok});assert(failed)
file.writeText=write
assert.equal(read(3).t,8)
console.log('PASS lost storage index and silent truncation')
// Simulate process death after a journal commit, without onHide or manual save.
function cold(){
 const v=mod('common/vault',{file,storage})
 const app=mod('app',{market:engine,charts:mod('common/analytics'),storageKit:v})
 app.bridge({launch:'load',id:1})
 const ui=mod('pages/index/index',{$app:app,router:{replace(){}}})
 Object.assign(ui,ui.data);ui.onInit();ui.onShow()
 assert(ui.overview)
 return ui
}
let quick=open('quick',1)
drain();quick.deal()
const desk=mod('pages/desk/desk',{$app:a,router:{replace(){}}})
Object.assign(desk,desk.data);desk.onInit();desk.details()
let page=mod('pages/index/index',{$app:a,router:{replace(){}}})
Object.assign(page,page.data);page.onInit()
page.jump(1);page.jump(1);page.jump(1)
assert(page.overview);drain()
delete keys.capital1
page=cold();page.assets();page.jump(1)
assert.match(page.rows[0].label,/EQ10-/)
const old=read(1),latest='internal://app/c1_'+old.bank+'_18'
disk[latest]=JSON.stringify(JSON.parse(disk[latest]).slice(0,18))
delete disk['internal://app/c1_'+(1-old.bank)+'_18']
delete keys.capital1
page=cold();page.assets();page.jump(1)
assert.match(page.rows[0].label,/EQ10-/)
console.log('PASS order autosave cold restart without onHide, missing index, legacy manifest')
let dark=open('quick',2)
dark.onHide();drain();dark.onShow()
assert.equal(dark.saved,'已保存')
console.log('PASS save finished while hidden')
