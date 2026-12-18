function num(x){return String(Math.round(x*100)/100)}
function pct(x){return num(x)+'%'}
function day(t){return 'D'+(1+Math.floor(t/4))}
function research(i,w,E,add,countries,types){
 var a=w.a[i],c=w.c[i%3],k=E.kind(i),e=a.e,p=a.p
 add(countries[i%3],types[k])
 if(!k){
 add('营收 / 股',num(e*7));add('每股利润',num(e));add('市盈率',num(p/e));add('市净率',num(p/(e*8)))
 add('季分红 / 股',num(e*.05));add('负债 / 股',num(e*3));add('预期利润',num(e*(1+c.exp/100)))
 add('同行市盈率',num(w.a[(i+3)%18].p/w.a[(i+3)%18].e))
 }else if(k===1){add('供应量 · 万',num(a.anchor));add('市值 · 万',num(a.anchor*p));add('开发指数',num(e*10))}
 else if(k===2){add('对手币',countries[(i+1)%3]);add('利差',pct(c.rate-w.c[(i+1)%3].rate))}
 else if(k===3){add('产量',num(e*20));add('需求',num(e*20+c.g));add('库存',num(a.anchor*3))}
 else if(k===4){add('面值 / 到期',100+' '+day(a.end));add('票息',pct(e));add('信用',c.g>0?'AA':'B');add('当期收益',pct(e*100/p))}
 else{add('净值',num(a.f));add('等份持仓',i-32+'/'+(i-26)+'/'+(i-20));add('管理费','0.6%');add('成立收益',pct(100*(p/a.anchor-1)))}
 add('模型估值',num(a.f));add('分析师',p<a.f*.85?'低估':p>a.f*1.15?'高估':'中性')
 add('GDP 增长',pct(c.g));add('通胀',pct(c.inf));add('基准利率',pct(c.rate));add('失业率',pct(c.job))
}
function plot(ui,w,page,style,span,color){
 var data=page==='nav'?w.nav:w.h,lo=1e12,hi=-1e12,v=[],bars=[],n=data.length,vol=page!=='nav'&&style===2
 for(var i=Math.max(0,n-16*span);i<n;i+=span){
 var start=0,end=0,h=-1e12,l=1e12,total=0
 for(var j=i;j<Math.min(n,i+span);j++){
 end=page==='nav'?data[j]:data[j][1];if(j===i)start=end
 l=Math.min(l,end);h=Math.max(h,end);if(page!=='nav')total+=data[j][2]
 }
 if(vol){start=l=0;end=h=total}
 if(!style||page==='nav'){start=v.length?v[v.length-1][1]:end;h=Math.max(start,end);l=Math.min(start,end)}
 lo=Math.min(lo,l);hi=Math.max(hi,h);v.push([start,end,l,h])
 }
 var scale=90/Math.max(.001,hi-lo)
 for(i=0;i<v.length;i++){
 var z=v[i]
 if(!style||page==='nav'){
 for(var l=0;l<4;l++){
 var y=z[0]+(z[1]-z[0])*l/4,y2=y+(z[1]-z[0])/4
 bars.push({gap:Math.floor((hi-Math.max(y,y2))*scale)+2,top:0,body:Math.max(2,Math.ceil(Math.abs(y2-y)*scale)+1),tail:0,color:color(z[1]-z[0])})
 }
 continue
 }
 bars.push({gap:Math.floor((hi-z[3])*scale)+2,top:Math.floor((z[3]-Math.max(z[0],z[1]))*scale),body:Math.max(1,Math.floor(Math.abs(z[1]-z[0])*scale)),tail:Math.floor((Math.min(z[0],z[1])-z[2])*scale),color:color(z[1]-z[0])})
 }
 ui.line=!style||page==='nav';for(var idx=0;idx<bars.length;idx++){
 var bar=bars[idx]
 bar.width=ui.line?'1.55%':'6%'
 bar.thick=ui.line?'100%':'7px'
 bar.gap+='%';bar.body+='%';bar.top+='%';bar.tail+='%'
 }
 ui.bars=bars;ui.hint=n?'低 '+num(lo)+'    高 '+num(hi):'推进时间以积累行情'
 ui.styleName=page==='nav'?'日净值':['折线','K 线','成交量'][style];ui.interval=span+(page==='nav'?' 日':' 时段')
}
export default {research:research,plot:plot}
