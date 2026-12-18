import vault from '../../common/vault.js'
var E
var w=null,page='slots',offset=0,stack=[],items=[],locked=false,timer=null,running=0,remain=0,hidden=false
var hiddenAt=0
var slots=['...','...','...'],id=1,mode=0,diff=1,scene=0,seed=42,money=10000,target=125
var filter=0,fav=false,screen=0,o,b,selected,from=0,to=1,amount=100,theme=0,dense=0,reverse=0,perf=1,speed=1,auto=1,landing=0
var custom=0,rules={vol:100,crisis:10,fee:8,lev:3}
var style=0,span=1,msg='',sim=null,cursor=0,job=0,backlog=0
var modes=['自由交易','金融生涯','金融挑战','金融沙盒'],levels=['入门','标准','专业','极限'],scenes=['金融危机','高通胀','去杠杆','资产泡沫','财富积累','稳健投资','自定义']
var types=['股票','代币','外汇','商品','债券','ETF'],banks=['现金','现货','保证金','衍生品','银行'],countries=['岚洲 LUM','北湾 NAR','赤原 SOL']
var orders=['市价','限价','止损','止盈','止损限价','移动止损','OCO','条件 ≥'],contracts=['现货','期货','看涨期权','看跌期权']
var bots=['定投','网格','再平衡','趋势','价值','事件','控险','价差回归','自定义']
var events=['央行加息','财政刺激','信贷危机','贸易摩擦','技术突破','企业停牌','自然灾害','资产泡沫','黑天鹅']
function num(x){return String(Math.round(x*100)/100)}
function pct(x){return num(x)+'%'}
function day(t){return 'D'+(1+Math.floor(t/4))}
function color(x){return (x>=0)!==!!reverse?'#53e8b2':'#ff7987'}
function add(label,value,act,arg,c){
 items.push({label:label,value:value===undefined?'':String(value),icon:act?(act==='go'?'>':'+'):'·',color:c||'#c0d4eb',a:act,n:arg})
}
function link(l,p,v){add(l,v||'›','go',p)}
function set(l,v,k){add(l,v,'set',k)}
function stop(){job=0;if(timer!==null)clearTimeout(timer);timer=null;running=0}
function go(ui,p){
 if(p!==page){if(stack.length<10)stack.push([page,offset]);page=p;offset=0}
 draw(ui)
}
function root(ui,p){stack=[];page=p;offset=0;draw(ui)}
function prevPage(ui){var last=stack.pop();page=last?last[0]:w?'home':'slots';offset=last?last[1]:0;draw(ui)}
function readSlots(ui){
 locked=true
 function next(j){if(j===4){locked=false;root(ui,'slots');return}
 vault.head(j,function(s){slots[j-1]=s===null?'读取失败':s?s.slice(1):'新建';next(j+1)})}
 next(1)
}
function save(ui,dest,leave){
 if(!w||locked)return
 locked=true
 var old=w.slot,bank=w.bank
 w.stamp=Date.now()-backlog*60000
 w.pref=[theme,dense,reverse,perf,speed,auto,landing,filter,screen]
 vault.save(dest,w,function(ok){
 locked=false
 if(dest!==id){w.slot=old;w.bank=bank}
 msg=ok?'已保存至 '+dest:'保存失败 · 保留旧档'
 if(ok&&leave){stop();w=null;readSlots(ui)}else if(!hidden)draw(ui)
 })
}
function load(ui){
 locked=true
 vault.load(id,function(x){
 locked=false
 if(!x){msg='存档损坏';go(ui,'reset');return}
 w=x;lastSave=w.t
 var p=w.pref||[0,0,0,1,1,1,0]
 theme=p[0];dense=p[1];reverse=p[2];perf=p[3];speed=p[4];auto=p[5];landing=p[6];filter=p[7]||0;screen=p[8]||0
 backlog=w.offline?Math.max(0,Math.floor((Date.now()-w.stamp)/60000)):0
 root(ui,'home')
 if(backlog)go(ui,'catchup')
 })
}
function tick(ui,count){
 for(var i=0;i<count&&!w.bankrupt;i++){
 E.step(w)
 if(remain>0)remain--
 if(job&&backlog>0)backlog--
 if(w.alarm&&auto||remain===0&&running===2){stop();break}
 }
 if(w.bankrupt){stop();root(ui,'broke');return}
 if(!running)job=0
 draw(ui)
 if(w.t-lastSave>=40&&!locked){lastSave=w.t;save(ui,id,false)}
}
var lastSave=0
function schedule(ui){
 if(!running||hidden)return
 timer=setTimeout(function(){
 timer=null
 if(!locked)tick(ui,running===2?Math.min(remain,[1,4,8][perf]):speed)
 schedule(ui)
 },running===2?50:[1500,800,420][perf])
}
function play(ui,n,offline){
 stop();job=offline;remain=n;running=n?2:1;root(ui,'home');schedule(ui)
}
function research(i){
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
function plot(ui){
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
 ui.line=!style||page==='nav';ui.bars=bars;ui.hint=n?'低 '+num(lo)+'    高 '+num(hi):'推进时间以积累行情'
 ui.styleName=page==='nav'?'日净值':['折线','K 线','成交量'][style];ui.interval=span+(page==='nav'?' 日':' 时段')
}
function menu0(ui,title,hint){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0
 if(page==='slots'){
 for(i=0;i<3;i++)add('世界 0'+(i+1),slots[i],'slot',i+1)
 link('玩法入门','help');link('金融词典','dict')
 }else if(page==='new'){
 title='创建世界';hint='空位 0'+id+' · 点选调整'
 add('开始游戏','确认','start');set('模式',modes[mode],'mode');set('难度',levels[diff],'diff');set('初始资金',money,'money');set('世界种子',seed,'seed')
 set('自定义规则',custom?'开启':'关闭','custom')
 if(custom){set('波动率',rules.vol+'%','cvol');set('危机概率',rules.crisis+'%','ccrisis');set('费率',rules.fee+' bp','cfee');set('杠杆上限',rules.lev,'clev')}
 if(mode===2){set('挑战',scenes[scene],'scene');set('目标净值',target+'%','target')}
 }else if(page==='home'){
 hint=w.notice||hint
 if(landing)link('我的组合','portfolio',num(v))
 add('金融市场',E.name(w,s),'market',0);add('自选行情',w.fav.length,'market',1)
 if(!landing)link('我的组合','portfolio',num(v))
 link('订单管理','orders',String(w.orders.length));link('银行信用','bank','分 '+E.credit(w))
 link('财经研究','news');link('量化策略','bots',w.bots.length+'/3');link('时间控制','time');link('游戏设置','settings');link('存档管理','save')
 link('生涯档案','record');link('操作指南','help');link('金融词典','dict')
 if(w.mode===3)link('沙盒工具','sandbox')
 if(backlog)link('离线结算','catchup')
 }
 else return menu1(ui,title,hint)

 return [title,hint]
}
function menu1(ui,title,hint){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0
 if(page==='market'){
 title=fav?'自选行情':'金融市场';hint='点行情查看 · 右上角控制时间'
 set('市场分类',filter?types[filter-1]:'全部','filter');set('筛选',['全部','低估','上涨','交易中'][screen],'screen')
 for(i=0;i<48;i++){
 a=w.a[i]
 if(fav&&w.fav.indexOf(i)<0||filter&&E.kind(i)!==filter-1||screen===1&&a.f<=a.p||screen===2&&a.m<=0||screen===3&&!E.open(w,i))continue
 add(E.name(w,i),num(a.p),'select',i,color(a.m))
 }
 if(items.length===2)add('暂无匹配','调整筛选')
 }else if(page==='detail'){
 a=w.a[s];title=E.name(w,s);hint=num(a.p)+'   '+pct(a.m*100)+'   '+(E.open(w,s)?'交易中':'休市')
 add('委托交易','买 / 空','ticket');link('价格与量','chart',w.h.length+' 样本');link('基本面','research',types[E.kind(s)])
 add('自选',w.fav.indexOf(s)<0?'加入':'移除','fav');add('创建策略','+','bot')
 add('时段涨幅',pct(a.m*100));add('剩余流动性',a.left);add('交易时段',E.kind(s)===1?'全天':E.kind(s)===2?'工作日':E.kind(s)===3?'每日三档':s%3===0?'00 / 06':s%3===1?'18 / 00':'12 / 18')
 }else if(page==='research'){title='研究终端';hint=E.name(w,s);research(s)}
 else if(page==='trade'){
 title=o.close?'平仓委托':'委托交易';hint=E.name(w,o.i)+'    '+num(E.quote(w,o))
 link('预览订单','preview');set('订单',orders[o.type],'type')
 if(o.close){add('合约',contracts[o.k]);add('数量',o.q);add('方向',o.short?'卖出':'回补')}
 if(!o.close){set('方向',o.short?'做空':'做多','short');set('数量',o.q,'q');set('品种',contracts[o.k],'k')
 if(o.k){set('到期',day(o.end),'end');if(o.k>1)set('行权价',num(o.strike),'strike')}
 set('杠杆',o.l+'x','l');set('保证金',o.iso?'逐仓':'全仓','iso')}
 if(o.type>1&&o.type!==5)set('触发价',num(o.trigger),'trigger')
 if(o.type===1||o.type===4||o.type===6)set('限价',num(o.limit),'limit')
 if(o.type===5)set('回撤',o.trail+'%','trail')
 }else if(page==='preview'){
 title='订单预览';x=E.risk(w,o);hint=o.close?'平仓 · 可能分批':'杠杆或做空有强平风险'
 add(E.name(w,o.i),orders[o.type]);add((o.short?'卖出':'买入')+o.q,contracts[o.k]);add('预计成交价',num(x.price));add('费用 / 首批',num(x.fee));add('确认委托',o.close?'平仓':num(x.cost),'send')
 add('本批数量',x.n);add('杠杆',o.l+'x');add('余量','持续挂单')
 }
 else return menu2(ui,title,hint)

 return [title,hint]
}
function menu2(ui,title,hint){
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
 else return menu3(ui,title,hint)

 return [title,hint]
}
function menu3(ui,title,hint){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0
 if(page==='news'){
 title='财经研究';hint='下次政策与事件 '+day(w.t+28-w.t%28)
 link('当前标的','research',E.name(w,s));link('经济日历','calendar');link('资产档案','past')
 for(i=0;i<3;i++){c=w.c[i];add(countries[i],'利率 '+pct(c.rate));add('增长 / 预期',num(c.g)+'/'+num(c.exp));add(['科技','工业','消费'][i]+'景气',num(w.industry[i]))}
 for(i=w.news.length-1;i>=0;i--){x=w.news[i];add(day(x[0])+' '+events[x[1]],countries[x[2]])}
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
 set('仓位上限',b.cap,'cap');set('阈值',pct(b.threshold),'threshold')
 if(b.type===8){set('时段涨幅',b.op?'< 阈值':'> 阈值','op');set('组合',b.logic?'或':'且','logic');set('估值',b.second?'高估':'低估','second');set('执行',b.act?'平仓':'买入','act')}
 add('历史回测',w.h.length+' 样本','test')
 if(selected<0)add('启用策略','确认','enable')
 else add('移除策略','保留持仓','remove')
 }else return menu4(ui,title,hint)
 return [title,hint]
}
function menu4(ui,title,hint){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0
 if(page==='settings'||page==='sandbox'){
 title=page==='settings'?'偏好设置':'沙盒工具'
 if(page==='settings'){
 set('主题',theme?'琥珀':'薄荷','theme');set('每页行数',dense?6:5,'dense');set('上涨颜色',reverse?'红':'绿','reverse');set('性能',['节能','均衡','高性能'][perf],'perf');set('离线模拟',w.offline?'开启':'关闭','offline');set('事件暂停',auto?'开启':'关闭','auto');set('首页首项',landing?'组合':'市场','landing')
 }else{
 set('波动率',w.vol+'%','vol');set('危机概率',w.crisis+'%','crisis');set('费用',w.fee+' bp','fee');set('杠杆上限',w.lev,'lev');set('涨跌限制',w.limit+'%','limitRule');set('政策利率',pct(w.c[0].rate),'rate')
 for(i=0;i<events.length;i++)add(events[i],'触发','shock',i)
 }
 }else if(page==='save'){
 title='存档管理';hint='当前世界 0'+id
 add('手动保存','写入','save');add('保存并退出','选世界','leave')
 for(i=1;i<=3;i++)if(i!==id)add('复制至 0'+i,'仅空位','copy',i)
 link('重开此世界','reset')
 }else if(page==='reset'||page==='broke'){
 title=page==='broke'?'破产清算':'重新开始';hint='保存新进度后替换原世界'
 add('确认重开','重新配置','reset')
 if(page==='broke')add('债务重组','保留时间','rebuild')
 }else if(page==='catchup'){
 title='离线结算';hint='待处理 '+backlog+' 时段'
 add('逐段继续',Math.min(120,backlog),'catch');add('放弃余量','跳过','skip')
 }else if(page==='record'){
 title=modes[w.mode];hint='世界 '+w.seed+' · '+levels[w.diff]
 add('历史峰值',num(w.peak));add('成交次数',w.trades);add('首次成交',w.badge%2?'完成':'未达成');add('增值 10%',w.badge&2?'完成':'未达成');add('历经 90 天',w.badge&4?'完成':'未达成')
 if(w.mode===2)add(scenes[w.scene],w.won?'成功':w.target+'%')
 if(w.mode===1){add('进阶条件','成交 4 笔');add('信用 / 净值','55 / 90%')}
 var rank=[[w.seed,w.peak,w.mode]]
 for(i=0;i<w.records.length;i++)if((w.records[i][2]===3)===(w.mode===3))rank.push(w.records[i])
 rank.sort(function(u,z){return z[1]-u[1]})
 add('本地峰值榜',w.mode===3?'沙盒':'常规')
 for(i=0;i<rank.length;i++)add((i+1)+' · #'+rank[i][0],num(rank[i][1]))
 }else if(page==='help'){
 title='操作指南';hint='底部翻页 · 标题返回首页'
 add('1 选择市场','点资产');add('2 委托交易','预览确认');add('3 右上时间','推进');add('4 我的组合','点仓平仓');add('5 银行信用','转入资金');add('做空与杠杆','用保证金');add('合约交易','用衍生品');add('长按无效','单击切换')
 }else if(page==='dict'){
 title='金融词典';add('净值','资产减债');add('敞口','持仓市值');add('滑点','成交偏差');add('回撤','距峰值跌幅');add('强平','保证金不足');add('OCO','二选一');add('基点 bp','0.01%');add('夏普','风险调整收益')
 }else if(ui.chart)title=page==='nav'?'净值历史':E.name(w,s)

 return [title,hint]
}
function draw(ui){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0,title='Capital',hint=w?'净值 '+num(v)+'   '+pct(100*(v/w.start-1)):'本地世界 · 选择空位开始'
 items=[]
 ui.chart=page==='chart'||page==='nav'
 ui.bg=theme?'#10141a':'#050d18';ui.panel=theme?'#252b32':'#102238';ui.accent=theme?'#ffcb72':'#6bf2cf'
 ui.rh=dense?15:18;ui.font=dense?16:18
 ui.time=w?day(w.t)+' '+['00','06','12','18'][w.t%4]+(running?' ›':' II'):'OFFLINE'
 var labels=menu0(ui,title,hint)
 title=labels[0];hint=labels[1]
 var size=dense?6:5
 if(offset>=items.length)offset=0
 ui.title=title;ui.hint=msg||hint;msg=''
 ui.rows=items.slice(offset,offset+size)
 ui.left=offset?'上一页':w&&page==='home'?'推进':'首页'
 ui.middle=page==='home'?'时间':page==='slots'?'指南':'返回'
 ui.right=offset+size<items.length?'下一页':offset?'第一页':w?'主页':'指南'
 if(ui.chart)plot(ui)
}
function adjust(k){
 if(k==='custom')custom=1-custom
 else if(k==='cvol')rules.vol=rules.vol%200+25
 else if(k==='ccrisis')rules.crisis=(rules.crisis+5)%105
 else if(k==='cfee')rules.fee=(rules.fee+1)%31
 else if(k==='clev')rules.lev=rules.lev%8+1
 else if(k==='mode')mode=(mode+1)%4
 else if(k==='diff')diff=(diff+1)%4
 else if(k==='money')money=money>=100000?1000:money*10
 else if(k==='seed')seed=(seed*73+17)%9999+1
 else if(k==='scene'){scene=(scene+1)%7;target=scene===5?105:125}
 else if(k==='target')target=target>=200?105:target+5
 else if(k==='filter')filter=(filter+1)%7
 else if(k==='screen')screen=(screen+1)%4
 else if(k==='type')o.type=(o.type+1)%8
 else if(k==='q')o.q=o.q===1?5:o.q===5?10:o.q===10?50:o.q===50?100:1
 else if(k==='short'||k==='iso')o[k]=1-o[k]
 else if(k==='l')o.l=o.l%w.lev+1
 else if(k==='k'||k==='end'||k==='strike'){
 if(k==='k')o.k=(o.k+1)%4
 if(k==='end')o.end=w.t+(o.end-w.t>=360?28:o.end-w.t===28?120:360)
 if(k==='strike')o.strike=o.strike>w.a[o.i].p*1.15?w.a[o.i].p*.8:o.strike+w.a[o.i].p*.05
 o.ext=o.limit=o.trigger=E.quote(w,o)
 }
 else if(k==='trigger'||k==='limit'){var px=E.quote(w,o);o[k]=o[k]>=px*1.1?px*.9:o[k]+px*.01}
 else if(k==='trail')o.trail=o.trail%10+1
 else if(k==='amount')amount=amount>=10000?10:amount*10
 else if(k==='from')from=(from+1)%5
 else if(k==='to')to=(to+1)%5
 else if(k==='strategy')b.type=(b.type+1)%9
 else if(k==='cap')b.cap=b.cap%20+5
 else if(k==='threshold')b.threshold=b.threshold>=10?-5:b.threshold+1
 else if(k==='op'||k==='logic'||k==='act'||k==='second')b[k]=1-b[k]
 else if(k==='theme')theme=1-theme
 else if(k==='dense'){dense=1-dense;offset=0}
 else if(k==='reverse')reverse=1-reverse
 else if(k==='perf')perf=(perf+1)%3
 else if(k==='speed')speed=speed%8+1
 else if(k==='auto')auto=1-auto
 else if(k==='landing')landing=1-landing
 else if(k==='offline')w.offline=1-w.offline
 else if(k==='vol')w.vol=w.vol%200+25
 else if(k==='crisis')w.crisis=(w.crisis+5)%105
 else if(k==='fee')w.fee=(w.fee+1)%31
 else if(k==='lev')w.lev=w.lev%8+1
 else if(k==='limitRule')w.limit=w.limit%30+5
 else if(k==='rate')w.c[0].rate=(w.c[0].rate+1)%15
}
function test(ui){
 E.chunk(sim,w.h,cursor);cursor+=8
 if(cursor<w.h.length){timer=setTimeout(function(){test(ui)},30);return}
 msg='回测 '+pct(100*(E.balance(sim)/sim.start-1))+' · '+sim.trades+' 笔'
 sim=null;locked=false;draw(ui)
}
function action(ui,x){
 var a=x.a,n=x.n,i
 if(!a)return
 stop()
 if(a==='go')return go(ui,n)
 if(a==='slot'){id=n;if(slots[n-1]==='新建')return go(ui,'new');return load(ui)}
 if(a==='set')adjust(n)
 if(a==='start'){
 filter=0;screen=0
 var rec=w?w.records:[]
 if(w){rec.push([w.seed,w.peak,w.mode]);if(rec.length>8)rec.shift()}
 w=E.world(seed,mode,diff,money,scene);if(custom){w.vol=rules.vol;w.crisis=rules.crisis;w.lev=rules.lev;w.fee=rules.fee}w.target=target;w.records=rec;backlog=0;lastSave=0
 root(ui,'home');return save(ui,id,false)
 }
 if(a==='market'){fav=n;return go(ui,'market')}
 if(a==='select'){if(w.sel!==n){w.sel=n;w.h=[];E.bar(w)}return go(ui,'detail')}
 if(a==='fav'){i=w.fav.indexOf(w.sel);if(i<0)w.fav.push(w.sel);else w.fav.splice(i,1)}
 if(a==='ticket'||a==='close'){o=a==='ticket'?E.ticket(w,w.sel):E.exit(w,w.pos[n]);return go(ui,'trade')}
 if(a==='send'){msg=E.submit(w,o);return root(ui,'home')}
 if(a==='cancel'){w.orders.splice(n,1);msg='已撤销'}
 if(a==='move')msg=E.transfer(w,from,to,amount)?'转账成功':'余额不足或账户相同'
 if(a==='loan')msg=E.loan(w,n?amount:-amount,n===2)?'债务已更新':'超出额度或余额不足'
 if(a==='bot'||a==='edit'){
 if(a==='bot'&&w.bots.length>=3){msg='策略已满';return draw(ui)}
 selected=a==='bot'?-1:n;b=selected<0?E.bot(w,w.sel,0):w.bots[n];return go(ui,'bot')
 }
 if(a==='enable'){w.bots.push(b);msg='策略已启用';return root(ui,'home')}
 if(a==='toggle')b.active=1-b.active
 if(a==='remove'){w.bots.splice(selected,1);return prevPage(ui)}
 if(a==='test'){
 if(w.sel!==b.i||w.h.length<2)msg='先选该资产并积累行情'
 else{locked=true;sim=E.replay(w,b);cursor=0;return test(ui)}
 }
 if(a==='shock')E.event(w,n,0)
 if(a==='play')return play(ui,0,0)
 if(a==='step')return tick(ui,1)
 if(a==='event')return play(ui,28-w.t%28,0)
 if(a==='day'){i=Math.floor(w.t/4)+1;while(i%7>=5||i%90===59)i++;return play(ui,4*i-w.t,0)}
 if(a==='save'||a==='leave')return save(ui,id,a==='leave')
 if(a==='copy'){locked=true;return vault.head(n,function(s){locked=false;if(s==='')save(ui,n,false);else{msg='目标非空或不可用';draw(ui)}})}
 if(a==='reset')return go(ui,'new')
 if(a==='rebuild'){w.cash=[w.start*.1,w.start*.1,0,0,0];w.debt=w.start*.1;w.bankrupt=0;w.pledge=0;w.bots=[];return root(ui,'home')}
 if(a==='catch')return play(ui,Math.min(120,backlog),1)
 if(a==='skip'){backlog=0;return root(ui,'home')}
 draw(ui)
}
export default {
 data:{title:'Capital',hint:'正在加载',time:'',rows:[],bars:[],bg:'#050d18',panel:'#102238',accent:'#6bf2cf',font:18,rh:18,left:'',middle:'',right:'',chart:false,line:true,interval:'',styleName:''},
 onInit:function(){var a=typeof getApp==="function"?getApp():$app;E=(a.data||a).market;readSlots(this)},
 onShow:function(){
 hidden=false
 if(hiddenAt&&w&&w.offline&&!locked){backlog+=Math.max(0,Math.floor((Date.now()-hiddenAt)/60000));if(backlog&&!w.bankrupt)go(this,'catchup')}
 hiddenAt=0;if(!locked)draw(this)
 },
 onHide:function(){hiddenAt=Date.now();hidden=true;stop();if(sim){sim=null;locked=false}if(w&&!locked)save(this,id,false)},
 onDestroy:function(){hidden=true;stop();sim=null},
 choose:function(j){if(!locked&&items[offset+Number(j)])action(this,items[offset+Number(j)])},
 home:function(){if(!locked){stop();root(this,w?w.bankrupt?'broke':'home':'slots')}},
 clock:function(){if(!locked&&w&&!w.bankrupt&&page!=='trade'&&page!=='preview'&&page!=='new'){if(running){stop();draw(this)}else go(this,'time')}},
 info:function(){if(!locked&&page==='home'){stop();go(this,'risk')}},
 prev:function(){if(locked)return;if(offset){offset=Math.max(0,offset-(dense?6:5));draw(this)}else if(page==='home'){stop();tick(this,1)}else this.home()},
 next:function(){if(locked)return;var n=dense?6:5;if(offset+n<items.length){offset+=n;draw(this)}else if(offset){offset=0;draw(this)}else if(w)this.home();else go(this,'help')},
 back:function(){if(locked)return;stop();if(page==='broke')return;if(page==='home')go(this,'time');else if(page==='slots')go(this,'help');else prevPage(this)},
 styleChart:function(){if(!locked){style=(style+1)%3;if(style===1&&span===1)span=4;draw(this)}},
 period:function(){if(!locked){span=span===4?1:span*2;draw(this)}},
 advance:function(){if(!locked)tick(this,1)}
}
