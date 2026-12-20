import router from '@system.router'
var vault,selected=0,dead=false,timer,wait,serial=0,slot=null
function finish(ui,h){
 clearTimeout(wait);wait=null;slot=h
 ui.tag=h===null?'未能读取':h?'已保存 · '+h.slice(1):'全新世界'
 ui.primary=h===null?'重新读取':h?'继续游戏':'开始游戏'
 ui.secondary=h===null?(selected===3?'临时游玩（不保存）':'打开备用世界 04'):h?'操作指南':'自定义开局'
 ui.caption=h?'游戏进度':'初始资金'
 ui.value=h?h.slice(1):'¥10,000'
 ui.sub=h===null?'原存档受保护':selected===3?'独立存档 · 备用世界':h?'读取本地存档':'自由交易 · 标准'
}
function read(ui,i,failed){
 clearTimeout(wait)
 var token=++serial
 selected=(i+4)%4
 ui.name=selected===3?'备用世界 04':'世界 0'+(selected+1)
 finish(ui,null)
 if(failed)return
 ui.tag='检查存档';ui.primary='等待结果';slot=undefined
 function complete(h){
  if(dead||token!==serial)return
  serial++;finish(ui,h)
 }
 wait=setTimeout(function(){complete(null)},2200)
 try{vault.head(selected+1,complete)}catch(e){complete(null)}
}
function enter(mode,id){
 if(dead)return
 serial++;clearTimeout(wait);clearTimeout(timer);dead=true
 $app.bridge({launch:mode,id:id})
 router.replace({uri:'pages/index/index'})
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
 data:{name:'世界 01',tag:'检查存档',primary:'等待结果',secondary:'打开备用世界 04',caption:'',value:'',sub:'',active:0,columns:[]},
 onInit:function(){
  vault=$app.saves();dead=false
  var z=$app.bridge()
  $app.bridge(null)
  read(this,z&&z.last?z.last-1:0,z&&z.failed)
  animate(this)
 },
 onHide:function(){clearTimeout(timer);timer=null},
 onShow:function(){if(!dead&&this.columns.length<25&&!timer)animate(this)},
 onDestroy:function(){dead=true;serial++;clearTimeout(wait);clearTimeout(timer);timer=null},
 previous:function(){if(!dead)read(this,selected-1)},
 next:function(){if(!dead)read(this,selected+1)},
 swipe:function(e){if(e.direction==='left')this.next();if(e.direction==='right')this.previous()},
 start:function(){
  if(slot===undefined||dead)return
  if(slot===null)return read(this,selected)
  enter(slot?'load':'quick',selected+1)
 },
 options:function(){if(slot===null||slot===undefined){if(selected!==3)read(this,3);else enter('quick',0)}else enter(slot?'help':'new',selected+1)},
 guide:function(){enter('help',selected+1)}
}
