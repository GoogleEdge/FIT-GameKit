const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const dir='capital/entry/src/main/js/MainAbility/'
const keys={},timers=new Map()
let stalled=false,fail=false,writes=0,late
const env={setTimeout(fn){timers.set(fn,fn);return fn},clearTimeout(fn){timers.delete(fn)},
 file:{readText(o){late=o},writeText(){throw Error('unexpected file write')}},
 storage:{get(o){o.success(keys[o.key]||'')},set(o){assert(Buffer.byteLength(o.value)<128);assert(o.key.length<32);writes++;if(stalled)return;if(fail)return o.fail();keys[o.key]=o.value;o.success()}}}
function mod(n){return vm.runInNewContext(fs.readFileSync(dir+n+'.js','utf8').replace(/^import .*$/gm,'').replace('export default','out='),{...env})}
const v=mod('common/vault'),e=mod('common/engine'),w=e.world(32,0,1,10000,0)
function save(ok){let got;v.save(4,w,r=>got=r);assert.equal(got,ok)}
function load(){let x;mod('common/vault').load(4,y=>x=y);return x}
let result
v.save(1,w,x=>result=x)
for(const fn of [...timers.values()])fn()
assert.equal(result,false)
late.success({text:null})
w.testNote='测试中文记录'.repeat(12)
save(true);assert.equal(load().testNote,w.testNote)
for(let i=0;i<64;i++)e.step(w)
save(true);assert.equal(load().t,64)
fail=true;e.step(w);save(false);assert.equal(load().t,64)
fail=false;save(true);assert.equal(load().t,65)
assert.equal(timers.size,0)
console.log('PASS file stall, bounded fallback, UTF8, cold restore, failed commit',writes)
let callback
env.file={readText(o){o.fail()},writeText(o){callback=o.success}}
const h=mod('common/vault')
result=null
h.save(1,w,ok=>result=ok)
assert.equal(h.status(1),'保存中')
for(const fn of [...timers.values()])fn()
assert.equal(result,false)
assert.equal(h.status(1),'写入0失败')
callback()
assert.equal(h.status(1),'写入0失败')
h.save(4,w,ok=>assert(ok))
assert.equal(h.status(4),'已保存')
console.log('PASS stuck write timeout, ignored late completion and backup retry')
