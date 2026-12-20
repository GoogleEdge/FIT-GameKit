const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),P='capital/entry/src/main/js/MainAbility/'
const mod=(n,d={})=>vm.runInNewContext(fs.readFileSync(P+n+'.js','utf8').replace(/^import .*$/gm,'').replace('export default','out='),d)
const engine=mod('common/engine'),base={},cache={},storage={get(o){o.success(cache[o.key]||'')},set(o){cache[o.key]=o.value;o.success()}}
let fail=-1,disk=base,i=0
const file={writeText(o){if(i++===fail)return o.fail();disk[o.uri]=o.text;o.success()},readText(o){if(!disk[o.uri])return o.fail();o.success({text:disk[o.uri]})}}
const vault=mod('common/vault',{file,storage})
let w=engine.world(31,0,1,10000,0)
vault.save(2,w,x=>assert(x));engine.step(w)
for(fail=0;fail<19;fail++){
 i=0;disk={...base};let saved=null,restored=null
 vault.save(2,w,x=>saved=x);assert.equal(saved,false)
 const v=mod('common/vault',{file,storage})
 v.load(2,x=>restored=x);assert.equal(restored.t,0)
}
fail=-1;vault.save(2,w,x=>assert(x));cache.capital2='0D1'
for(i=0;i<19;i++){
 const backup=disk;disk={...backup};disk['internal://app/c2_1_'+i]='corrupt'
 let a=null;vault.load(2,x=>a=x);assert.equal(a.t,0)
 disk=backup
}
console.log('PASS 19 interrupted writes, 19 corrupt shards, stale primary index')
const d=mod('common/analytics')
let now=1000
function screen(dest){
 let env=mod('app',{market:engine,charts:d,storageKit:vault})
 w.pref=[0,0,0,1,1,1,0,0,0]
 env.bridge({w,id:2,t:w.t,backlog:0,from:'home',dest,offset:0,fav:0})
 let u=mod('pages/index/index',{$app:env,Date:{now:()=>now},clearTimeout,setTimeout})
 Object.assign(u,u.data);u.onInit();u.onShow();return u
}
let u=screen('market'),names=new Set()
for(let n=0;n<12;n++){
 u.rows.forEach(r=>names.add(r.label));now+=300;u.begin({globalY:288});u.drag({globalY:100});u.finish();u.swipe({direction:'up'})
}
assert.equal(names.size,48)
for(let n=0;n<8;n++){
 let v=screen('detail');v.jump(1);v.choose(0);if(n>=4){v.swipe({direction:'up'});now+=300}v.choose(n%4)
 assert.equal(v.rows[0].value,['市价','限价','止损','止盈','止损限价','移动止损','OCO','条件 ≥'][n])
 v.choose(3);v.choose(1);assert.equal(v.rows[3].value,'2x');v.jump(1);assert.equal(v.title,'订单预览')
}
console.log('PASS 48 swipe-accessible symbols, 8 order selectors and 2x leverage')
