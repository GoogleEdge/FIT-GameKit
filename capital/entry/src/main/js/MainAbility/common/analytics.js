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
function accounts(page,title,hint,w,E,orders,banks,amount,from,to,add,link,set,color){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0
 if(page==='orders'){
 title='挂单 · 点撤销';hint='成交按价格和流动性结算'
 for(i=0;i<w.orders.length;i++){x=w.orders[i];add(E.name(w,x.i),orders[x.type]+x.q,'cancel',i)}
 if(!w.orders.length)add('暂无挂单')
 link('交易复盘','log')
 }else if(page==='portfolio'){
 title='我的组合';link('持仓明细','positions',String(w.pos.length));link('收益风险','risk');link('净值曲线','nav');link('账户划转','transfer');link('交易复盘','log')
 for(i=0;i<5;i++)add(banks[i],num(E.balance(w,i)))
 }else if(page==='positions'){
 title='持仓 · 点平仓'
 for(i=0;i<w.pos.length;i++){p=w.pos[i];add(E.name(w,p.i)+' '+p.q,num(E.pnl(w,p)),'close',i,color(E.pnl(w,p)))}
 if(!w.pos.length)add('暂无持仓')
 link('收益与风险','risk')
 link('交易复盘','log')
 link('账户划转','transfer')
 }else if(page==='log'){
 title='最近交易'
 for(i=w.log.length-1;i>=0;i--){x=w.log[i];add(x[1],num(x[2]))}
 }else if(page==='risk'){
 title='收益与风险';var un=0,ex=0,m=0,sum=0,sq=0,n=w.nav.length-1
 for(i=0;i<w.pos.length;i++){p=w.pos[i];un+=E.pnl(w,p);ex+=Math.abs(p.q)*E.quote(w,p);if(p.b>1)m+=p.margin}
 for(i=1;i<=n;i++){x=w.nav[i]/w.nav[i-1]-1;sum+=x;sq+=x*x}
 add('交易已实现',num(w.real));add('浮动盈亏',num(un));add('总敞口',num(ex));add('保证金占比',pct(m*100/v));add('最大回撤',pct(w.dd));add('夏普 '+n+'日',n>1&&sq*n>sum*sum?num(sum/Math.sqrt(sq*n-sum*sum)*Math.sqrt(365)):'--')
 add('累计手续费',num(w.fees));add('风险助手',ex>v*1.5?'降低杠杆':w.dd>20?'回撤偏高':'关注分散')
 }else if(page==='bank'||page==='transfer'){
 title=page==='bank'?'银行信用':'资金划转';hint='现金 '+num(w.cash[0])+'   存款 '+num(w.cash[4])
 set('金额',amount,'amount')
 if(page==='bank'){
 link('存取与转账','transfer');add('个人借款',E.credit(w)+' 分','loan',1);add('抵押借款',num(w.pledge),'loan',2);add('偿还债务',num(w.debt),'loan',0);add('存款年息',pct(w.c[0].rate));add('贷款年息',pct(w.c[0].rate+5))
 }else{set('转出',banks[from],'from');set('转入',banks[to],'to');add('可用',num(w.cash[from]));add('确认划转','执行','move')}
 }
 else return null

 return [title,hint]
}
var icons={portfolio:'wallet',orders:'orders',bank:'bank',news:'news',bots:'bot',time:'time',settings:'settings',save:'save',record:'flag',help:'info',dict:'book',sandbox:'settings',research:'book',chart:'market',risk:'alert',nav:'bars',transfer:'trade',positions:'wallet',log:'orders',preview:'orders',calendar:'time',start:'ok',send:'ok',move:'trade',cancel:'alert',close:'trade',loan:'coin',ticket:'trade',bot:'bot',fav:'star',reset:'alert',leave:'save',copy:'save',enable:'ok',remove:'alert',shock:'flag',day:'time',event:'news',step:'time',play:'market',test:'bars'}
function decorate(row,page,theme,E){
 var a=row.a,n=row.n,k=icons[a==='go'?n:a]||'info'
 if(a==='market')k=n?'star':'market'
 if(a==='slot')k=row.value==='新建'?'plus':'world'
 if(a==='select')k=['market','coin','trade','bars','orders','wallet'][E.kind(n)]
 if(a==='set')k=n==='money'||n==='amount'?'coin':n==='mode'?'flag':'settings'
 if(!a&&page==='risk')k='bars'
 if(!a&&page==='preview')k=row.label==='费用 / 首批'?'coin':row.label==='预计成交价'?'market':row.label==='到期日'?'time':row.label==='杠杆'?'alert':'orders'
 if(!a&&page==='research')k='bars'
 if(a==='set'&&n==='filter')k='market'
 row.icon='/common/fin/'+k+'.png'
 row.skin=a==='send'||a==='start'||a==='leave'?(theme?'#392e1e':'#16372e'):'#181818'
 if(a&&row.color==='#c0c0c0')row.color=k==='alert'?'#ff9080':theme?'#ffd286':'#70d2b2'
}
function dashboard(ui,v,w,msg,color){
 var t=String(Math.round(Math.abs(v))),a='',i,j,n=w.nav.length,points=[],out=[],lo=v,hi=v
 for(i=0;i<t.length;i++)a+=((i&&(t.length-i)%3===0)?',':'')+t.charAt(i)
 ui.total=(v<0?'-':'')+'¥'+a
 ui.big=a.length>11?23:a.length>8?31:43
 var r=Math.round((v/w.start-1)*10000),f=Math.abs(r)%100
 ui.gain=(r<0?'-':r>0?'+':'')+Math.floor(Math.abs(r)/100)+'.'+(f<10?'0':'')+f+'%'
 ui.ink=color(r)
 ui.note=msg||w.notice||day(w.t)
 // Last ten sessions plus the current mark, interpolated for short histories.
 for(i=0;i<=10;i++){
  var u=Math.max(0,n-10)+Math.min(n,10)*i/10
  j=Math.floor(u)
  var x=i===10?v:w.nav[j]+((j+1<n?w.nav[j+1]:v)-w.nav[j])*(u-j)
  points.push(x);lo=Math.min(lo,x);hi=Math.max(hi,x)
 }
 for(i=0;i<=10;i++)points[i]=hi===lo?4:Math.round(8*(hi-points[i])/(hi-lo))
 for(i=0;i<10;i++){
  var d=points[i+1]-points[i]
  out.push({y:(4+10*Math.min(points[i],points[i+1]))+'%',h:(7+10*Math.abs(d))+'%',vol:(5+Math.abs(d)*9)+'%',src:'/common/fin/s'+(d+8)+'.png'})
 }
 ui.spark=out
}
function extra(page,title,hint,w,E,countries,events,speed,bots,b,selected,add,link,set){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0
 if(page==='news'){
 title='财经研究';hint='下次政策与事件 '+day(w.t+28-w.t%28)
 if(w.news.length)add('最新快讯',events[w.news[w.news.length-1][1]],'flash',w.news.length-1)
 link('当前标的','research',E.name(w,s));link('经济日历','calendar');link('资产档案','past')
 for(i=0;i<3;i++){c=w.c[i];add(countries[i],'利率 '+pct(c.rate));add('增长 / 预期',num(c.g)+'/'+num(c.exp));add(['科技','工业','消费'][i]+'景气',num(w.industry[i]))}
 for(i=w.news.length-1;i>=0;i--){x=w.news[i];add(day(x[0])+' '+events[x[1]],countries[x[2]],'flash',i)}
 }else if(page==='past'){
 title='资产档案'
 for(i=w.past.length-1;i>=0;i--){x=w.past[i];add(day(x[0])+' #'+x[2],['拆股','增发','收购','退市','到期','清盘','换币'][x[3]])}
 }else if(page==='calendar'||page==='time'){
 title='交易日历';hint='周'+['一','二','三','四','五','六','日'][Math.floor(w.t/4)%7]+' · 每日四时段'
 add('下一交易日','跳转','day');add('下次事件',day(w.t+28-w.t%28),'event');add('推进一档','6 小时','step');set('倍速',speed+'x','speed');add('连续推进','启动','play')
 add('休市日','周六日');add('法定休市',day(w.t+(236-w.t%360+360)%360));add('数字资产','全天')
 }else if(page==='bots'){
 title='量化策略';hint='点策略管理 · 最多 3 个'
 for(i=0;i<w.bots.length;i++){x=w.bots[i];add(bots[x.type]+' '+E.name(w,x.i),x.active?'运行':'暂停','edit',i)}
 if(w.bots.length<3)add('新建策略',E.name(w,s),'bot')
 }else if(page==='bot'){
 title=E.name(w,b.i);hint='已实现 '+num(b.gain)+' · 只用历史样本'
 if(selected<0)set('策略',bots[b.type],'strategy')
 else add(bots[b.type],b.active?'暂停':'恢复','toggle')
 set('仓位上限',b.cap,'cap');set('阈值',pct(b.type===7?b.threshold/10:b.threshold),'threshold')
 if(b.type===7)add('双腿','现货+期货')
 if(b.type===8){set('时段涨幅',b.op?'< 阈值':'> 阈值','op');set('组合',b.logic?'或':'且','logic');set('估值',b.second?'高估':'低估','second');set('执行',b.act?'平仓':'买入','act')}
 add('历史回测',w.h.length+' 样本','test')
 if(selected<0)add('启用策略','确认','enable')
 else add('移除策略','保留持仓','remove')
 }else return null
 return [title,hint]
}
export default {extra:extra,dashboard:dashboard,decorate:decorate,accounts:accounts,research:research,plot:plot}
