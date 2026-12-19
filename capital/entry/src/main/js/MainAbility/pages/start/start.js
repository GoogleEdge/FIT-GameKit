import router from '@system.router'
var vault,slots=[],selected=0,busy=true,dead=false,timer
function display(ui,i){
 selected=(i+3)%3
 var h=slots[selected]
 ui.name='世界 0'+(selected+1)
 ui.tag=h===null?'读取失败':h?'已保存 · '+h.slice(1):'全新世界'
 ui.primary=h===null?'重试':h?'继续游戏':'开始游戏'
 ui.secondary=h?'操作指南':'自定义开局'
 ui.caption=h?'游戏进度':'初始资金'
 ui.value=h?h.slice(1):'¥10,000'
 ui.sub=h?'读取本地存档':'自由交易 · 标准'
 ui.active=selected
 busy=false
}
function read(ui,preferred){
 busy=true;slots=[]
 function one(i){
  if(dead)return
  if(i===3){
   var j=0
   while(j<3&&!slots[j])j++
   return display(ui,preferred>=0?preferred:j===3?0:j)
  }
  vault.head(i+1,function(s){slots.push(s);one(i+1)})
 }
 one(0)
}
function enter(ui,mode){
 if(busy||dead)return
 var i=selected
 if(slots[i]===null)return read(ui,i)
 busy=true
 vault.head(i+1,function(s){
  if(dead)return
  if(s!==slots[i]||s===null)return read(ui,i)
  $app.bridge({launch:mode,id:i+1})
  dead=true
  router.replace({uri:'pages/index/index'})
 })
}
function animate(ui){
 var levels=[12,18,22,17,28,35,26,33,40,36,53,61,52,48,57,68,65,72,83,74,69,82,92,88,94]
 var began=Date.now(),bars=[]
 function reveal(){
  if(dead)return
  var t=Math.max(0,Math.min(1,(Date.now()-began)/260))
  var count=1+Math.floor(24*(1-Math.pow(1-t,3)))
  while(bars.length<count){
   var i=bars.length,a=levels[i],b=i?levels[i-1]:6
   bars.push({h:(Math.min(a,b)-5)+'%',size:(Math.abs(a-b)+2)+'%',ink:a<b?'#fd7978':'#40efb8'})
  }
  ui.columns=bars.slice(0)
  timer=t<1?setTimeout(reveal,45):null
 }
 reveal()
}
export default {
 data:{name:'世界 01',tag:'正在读取',primary:'请稍候',secondary:'',caption:'',value:'',sub:'',active:0,columns:[]},
 onInit:function(){
  vault=$app.saves();dead=false
  var z=$app.bridge()
  $app.bridge(null)
  read(this,z&&z.last?z.last-1:-1)
  animate(this)
 },
 onHide:function(){clearTimeout(timer);timer=null},
 onShow:function(){if(!dead&&this.columns.length<25&&!timer)animate(this)},
 onDestroy:function(){dead=true;clearTimeout(timer);timer=null},
 previous:function(){if(!busy)display(this,selected-1)},
 next:function(){if(!busy)display(this,selected+1)},
 swipe:function(e){if(e.direction==='left')this.next();if(e.direction==='right')this.previous()},
 start:function(){enter(this,slots[selected]?'load':'quick')},
 options:function(){enter(this,slots[selected]?'help':'new')},
 guide:function(){enter(this,'help')}
}
