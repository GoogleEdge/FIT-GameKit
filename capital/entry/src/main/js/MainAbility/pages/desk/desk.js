import router from '@system.router'
var z,w,E,o,limit,priceTimer,blink,anchor=0,start=0,slide=-1,leaving=false,busy=false,hidden=0
var bounce=null,finalGraph=false
var mint='#3ef2bb',red='#ff7778',gold='#ffce46'
function fmt(x){return String(Math.round(x*100)/100)}
function col(x){return (x>=0)!==!!w.pref[2]?mint:red}
function px(e){return typeof e.globalX==='number'?e.globalX:e.touches&&e.touches.length?e.touches[0].globalX:e.localX}
function clear(){
 clearTimeout(priceTimer);clearTimeout(blink);clearTimeout(bounce);slide=-1
}
function checkpoint(){
 if(!z.id)return
 w.stamp=Date.now()-z.backlog*60000
 $app.saves().save(z.id,w,function(ok){if(!ok)w.notice='保存失败'},true)
}
function leave(dest,msg){
 if(leaving||busy)return
 leaving=true;clear()
 z.dest=dest;z.msg=msg
 $app.bridge(z)
 router.replace({uri:'pages/index/index'})
}
function candles(ui,n){
 clearTimeout(priceTimer)
 var a=w.h,groups=[],i,p,lo=1e20,hi=-1e20,m=1,prev=null
 for(i=0;i<a.length;i++){
  var h=a[i],bucket=Math.floor(h[0]/n)
  if(!h[5]&&i&&h[1]===prev)continue
  if(!p||bucket!==p.b){
   var open=prev===null?h[1]:prev
   p={b:bucket,o:open,h:open,l:open,v:0}
   groups.push(p)
  }
  p.c=prev=h[1];p.h=Math.max(p.h,p.c);p.l=Math.min(p.l,p.c);p.v+=h[5]
 }
 groups=groups.slice(-24)
 for(i=0;i<groups.length;i++){
  p=groups[i];lo=Math.min(lo,p.l);hi=Math.max(hi,p.h);m=Math.max(m,p.v)
 }
 ui.barWidth=(96/Math.max(8,groups.length))+'%'
 var k=86/Math.max(.001,hi-lo),out=[]
 for(i=0;i<groups.length;i++){
  p=groups[i]
  var top=Math.max(p.o,p.c),bottom=Math.min(p.o,p.c)
  out.push({gap:(hi===lo?44:2+Math.round((hi-p.h)*k))+'%',wick:Math.round((p.h-top)*k)+'%',body:Math.max(2,Math.round((top-bottom)*k))+'%',tail:Math.round((bottom-p.l)*k)+'%',v:Math.ceil(98*p.v/m)+'%',color:col(p.c-p.o)})
 }
 ui.bars=out;ui.n=n;ui.status=(E.open(w,w.sel)?'交易中':'休市')+'   ·   点图推进 6 小时'
}
function show(ui){
 var a=w.a[w.sel]
 ui.title=E.name(w,w.sel);ui.price=fmt(a.p);ui.gain=(a.m>0?'+':'')+fmt(a.m*100)+'%';ui.ink=col(a.m)
 ui.star=w.fav.indexOf(w.sel)<0?'☆':'★'
 candles(ui,ui.n)
}
function report(ui){
 var x=w.news[z.n],policy=!x[1],unit=policy?'%':'',diff=Math.round((x[4]-x[3])*100)
 ui.flash=true
 ui.title='快讯'
 ui.stamp=['岚洲','北湾','赤原'][x[2]]+'   D'+(1+Math.floor(x[0]/4))+' '+['00','06','12','18'][x[0]%4]+':00'
 ui.headline=['央行宣布加息','财政刺激','信贷危机','贸易摩擦','技术突破','企业停牌','自然灾害','资产泡沫','黑天鹅'][x[1]]
 ui.delta=x.length<5?'历史事件':(diff>0?'+':'')+(policy?diff+' BP':fmt(diff/100)+' 冲击值')
 ui.old=x.length<5?'':fmt(x[3])+unit;ui.now=x.length<5?'':fmt(x[4])+unit
 ui.rise=diff>0;ui.graph=x.length>=5&&diff!==0;finalGraph=ui.graph
 if(ui.graph&&w.pref[3]){ui.graph=false;clearTimeout(priceTimer);priceTimer=setTimeout(function(){ui.graph=true},145)}
 ui.effect=['融资成本上升','内需获得支撑','信用压力加大','出口承压','生产效率改善','局部流动性下降','供应受阻','估值过热','风险偏好下降'][x[1]]
}
function update(ui,q,force){
 q=Math.max(1,Math.min(limit,Math.round(q)))
 if(!force&&o.q===q)return
 o.q=q
 var r=E.risk(w,o)
 ui.qty=String(q)+(E.kind(o.i)?' 份':' 股')
 var fraction=(q-1)/Math.max(1,limit-1),angle=fraction*Math.PI
 ui.mx=(47-45*Math.cos(angle))+'%'
 ui.my=(89-87*Math.sin(angle))+'%'
 ui.level=Math.round(fraction*100)+'%'
 ui.cost='预计金额   ¥'+fmt(q*r.price)
 ui.fee=!E.open(w,o.i)?'休市待开盘 · 费率 '+w.fee+' bp':!r.n?'等待流动性 · 费率 '+w.fee+' bp':(q>r.n?'分批成交':'市价')+' · 首批费用 '+fmt(r.fee)
 ui.shift='0%'
}
function order(ui,sell){
 if(busy||leaving||ui.order||ui.flash)return
 o=E.ticket(w,w.sel)
 if(sell){
  var i
  for(i=0;i<w.pos.length;i++){
   var p=w.pos[i]
   if(p.i===w.sel&&!p.k&&p.q>0&&p.b===1&&!p.bot){o=E.exit(w,p);break}
  }
  if(!o.close){ui.status='无可卖现货 · 做空请点标题';return}
  limit=o.q
 }else{
  limit=Math.min(99999,Math.floor(w.cash[1]/w.a[w.sel].p))
  while(limit>0){
   o.q=limit
   var r=E.risk(w,o),afford=Math.floor(w.cash[1]/(r.price*(1+w.fee/10000)))
   if(afford>=limit)break
   limit=afford
  }
  if(!limit){ui.status='现货余额不足';return}
 }
 ui.order=true;ui.title=(sell?'卖出':'买入')+E.name(w,w.sel)
 ui.caption=sell?'滑动卖出':'滑动买入';ui.tint=sell?red:mint
 clearTimeout(bounce);update(ui,1,true)
}
function move(ui,e){
 if(slide<0)return
 var d=px(e)-slide
 if(isFinite(d))ui.shift=Math.round(Math.max(0,Math.min(79,d*79/194)))+'%'
}
export default {
 data:{title:'',flash:false,order:false,price:'',gain:'',ink:mint,star:'',n:1,bars:[],status:'',qty:'',mx:'0%',my:'0%',level:'',barWidth:'4%',cost:'',fee:'',caption:'',tint:mint,shift:'0%',stamp:'',headline:'',delta:'',old:'',now:'',rise:false,graph:false,effect:''},
 onInit:function(){
  z=$app.bridge();E=$app.engine();leaving=false;busy=false;hidden=0
  if(!z){leaving=true;router.replace({uri:'pages/index/index'});return}
  w=z.w
  if(z.n>=0)report(this)
  else show(this)
 },
 onHide:function(){
  clear()
  if(!leaving&&!busy){
   this.shift='0%'
   hidden=Date.now();w.stamp=hidden-z.backlog*60000
   if(!z.id)return
   var source=w
   $app.saves().save(z.id,w,function(ok){if(!ok)source.notice='保存失败'},true)
  }
 },
 onShow:function(){if(hidden){if(this.flash)this.graph=finalGraph;else if(!this.order)show(this)}if(!w.offline)hidden=0;if(hidden&&w.offline){z.backlog+=Math.max(0,Math.floor((Date.now()-hidden)/60000));hidden=0;if(z.backlog&&!busy)leave('catchup')}},
 onDestroy:function(){clear()},
 back:function(){if(this.order){clearTimeout(bounce);slide=-1;this.order=false;show(this)}else leave(z.from)},
 details:function(){if(!this.order)leave(this.flash?'news':'detail')},
 favorite:function(){var j=w.fav.indexOf(w.sel);if(j<0)w.fav.push(w.sel);else w.fav.splice(j,1);this.star=j<0?'★':'☆';checkpoint()},
 bars1:function(){candles(this,1)},
 bars4:function(){candles(this,4)},
 bars28:function(){candles(this,28)},
 step:function(){
  if(busy||leaving||this.order||this.flash)return
  E.step(w);if(w.t%4===0||w.alarm)checkpoint()
  if(w.bankrupt)return leave('broke')
  if(w.alarm&&w.pref[5]){
   if(w.news.length&&w.news[w.news.length-1][0]===w.t){z.n=w.news.length-1;return report(this)}
   return leave('home')
  }
  show(this)
  if(!w.pref[3])return
  var ui=this
  ui.ink='#ffffff';clearTimeout(blink);blink=setTimeout(function(){ui.ink=col(w.a[w.sel].m)},170)
 },
 buy:function(){order(this,false)},
 sell:function(){order(this,true)},
 less:function(){update(this,o.q-1)},
 more:function(){update(this,o.q+1)},
 begin:function(e){if(!this.order)return;anchor=px(e);start=o.q},
 drag:function(e){
  if(!this.order)return
  var d=px(e)-anchor
  if(isFinite(d))update(this,start+d*(limit-1)/205)
 },
 arm:function(e){clearTimeout(bounce);this.shift='0%';var x=px(e);slide=x>=0&&x<112?x:-1},
 track:function(e){move(this,e)},
 cancel:function(){
  slide=-1;clearTimeout(bounce)
  var ui=this,from=parseInt(ui.shift,10),at=Date.now()
  function ease(){
   var u=Math.min(1,(Date.now()-at)/150)
   ui.shift=Math.round(from*Math.pow(1-u,3))+'%'
   if(u<1)bounce=setTimeout(ease,32)
  }
  if(from&&w.pref[3])ease();else ui.shift='0%'
 },
 finish:function(e){
  if(!this.order||busy||leaving||slide<0)return this.cancel()
  var dx=px(e)-slide
  if(!(dx>=174))return this.cancel()
  slide=-1;this.shift='0%'
  var result=E.submit(w,o)
  if(result.indexOf('拒单')===0||result==='订单不可用'){this.fee=result;return}
  leave('home',result)
 }
}
