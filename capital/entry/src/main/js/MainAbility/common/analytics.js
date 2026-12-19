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
 row.skin='/common/fin/'+(a==='send'||a==='start'||a==='leave'?'focus':theme?'warm':'card')+'.png'
 if(a&&row.color==='#c0d4eb')row.color=k==='alert'?'#ff9080':theme?'#ffd286':'#65ead6'
}
export default {decorate:decorate,accounts:accounts,research:research,plot:plot}
