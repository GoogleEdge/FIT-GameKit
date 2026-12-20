const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const dir='capital/entry/src/main/js/MainAbility/'
let timers=new Map(),late=[],route='',session=null,count=0
const env={setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)},router:{replace(x){route=x.uri}}}
function delay(ms){for(const [fn,t] of [...timers])if(t>=ms&&timers.delete(fn))fn()}
function mod(name,extra={}){
 return vm.runInNewContext(fs.readFileSync(dir+name+'.js','utf8').replace(/^import .*$/gm,'').replace('export default','out='),{...env,...extra})
}
const vault=mod('common/vault',{file:{readText(o){late.push(o)},writeText(){count++}},storage:{get(){},set(){count++}}})
const app=mod('app',{market:mod('common/engine'),charts:mod('common/analytics'),storageKit:vault})
function page(key){const u=mod('pages/'+key+'/'+key,{$app:app});Object.assign(u,u.data);u.onInit();return u}
let u=page('start')
u.next();assert.equal(u.name,'世界 02')
delay(1000);assert.equal(u.primary,'重新读取')
late[0].success({text:JSON.stringify(Array(18).fill(1))});assert.equal(u.primary,'重新读取')
u.options();assert.equal(u.name,'备用世界 04');delay(1000);u.options();assert.equal(app.bridge().id,0);assert.equal(route,'pages/index/index')
let game=page('index');assert(game.overview);assert.equal(game.saved,'临时局 · 不保存')
game.hub();game.jump(1);game.choose(0);assert.equal(route,'pages/start/start');assert.equal(count,0)
app.bridge({launch:'load',id:1});game=page('index');delay(1000)
assert.equal(app.bridge().failed,1)
u=page('start');assert.equal(u.primary,'重新读取');assert.equal(count,0)
console.log('PASS stalled boot, switching slots, late reads, guest isolation, load timeout')
