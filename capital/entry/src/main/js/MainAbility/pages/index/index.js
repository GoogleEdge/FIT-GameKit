var vault,analytics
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
var bots=['定投','网格','再平衡','趋势','价值','事件','控险','期现套利','自定义']
var events=['央行加息','财政刺激','信贷危机','贸易摩擦','技术突破','企业停牌','自然灾害','资产泡沫','黑天鹅']
function num(x){return String(Math.round(x*100)/100)}
function pct(x){return num(x)+'%'}
function day(t){return 'D'+(1+Math.floor(t/4))}
function color(x){return (x>=0)!==!!reverse?'#70d2b2':'#ff7987'}
function add(label,value,act,arg,c){
 items.push({label:label,value:value===undefined?'':String(value),color:c||'#c0c0c0',a:act,n:arg})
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
 msg=ok?leave?'':dest===id&&w.t===0?'':'已保存至 '+dest:'保存失败 · 保留旧档'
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
function menu0(ui,title,hint){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0
 if(page==='slots'){
 for(i=0;i<3;i++)add('世界 0'+(i+1),slots[i],'slot',i+1)
 }else if(page==='new'){
 title='创建世界';hint='空位 0'+id+' · 点选调整'
 add('开始游戏','确认','start');set('模式',modes[mode],'mode');set('难度',levels[diff],'diff');set('初始资金',money,'money');set('世界种子',seed,'seed')
 set('自定义规则',custom?'开启':'关闭','custom')
 if(custom){set('波动率',rules.vol+'%','cvol');set('危机概率',rules.crisis+'%','ccrisis');set('费率',rules.fee+' bp','cfee');set('杠杆上限',rules.lev,'clev')}
 if(mode===2){set('挑战',scenes[scene],'scene');set('目标净值',target+'%','target')}
 }else if(page==='home'||page==='hub'){
 if(page==='hub')title='功能菜单'
 hint=w.notice||hint
 if(landing)link('我的组合','portfolio',num(v))
 add('金融市场',E.name(w,s),'market',0);add('自选行情',w.fav.length,'market',1)
 if(!landing)link('我的组合','portfolio',num(v))
 link('订单管理','orders',String(w.orders.length));link('银行信用','bank','分 '+E.credit(w))
 link('财经研究','news');link('量化策略','bots',w.bots.length+'/3');link('交易日历','calendar');link('游戏设置','settings');link('存档管理','save')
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
 }else if(page==='research'){title='研究终端';hint=E.name(w,s);analytics.research(s,w,E,add,countries,types)}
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
 title='订单预览';x=E.risk(w,o);hint=o.close?'平仓 · 可能分批':!E.open(w,o.i)?'休市 · 将等待开盘':o.short||o.l>1||o.k?'杠杆或做空有强平风险':'现货 · 可能分批成交'
 add(E.name(w,o.i),orders[o.type]);add((o.short?'卖出':'买入')+o.q,contracts[o.k]);add('预计成交价',num(x.price));add('费用 / 首批',num(x.fee));add('确认委托',o.close?'平仓':num(x.cost),'send')
 add('本批数量',x.n);add('杠杆',o.l+'x');add('余量','持续挂单')
 if(o.k)add('到期日',day(o.end))
 if(o.k>1)add('行权价',num(o.strike))
 if(o.type===1||o.type===4||o.type===6)add('委托限价',num(o.limit))
 if(o.type>1)add(o.type===5?'回撤':'触发价',o.type===5?pct(o.trail):num(o.trigger))
 }
 else return menu2(ui,title,hint)

 return [title,hint]
}
function menu2(ui,title,hint){
 return analytics.accounts(page,title,hint,w,E,orders,banks,amount,from,to,add,link,set,color)||menu3(ui,title,hint)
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
 set('仓位上限',b.cap,'cap');set('阈值',pct(b.type===7?b.threshold/10:b.threshold),'threshold')
 if(b.type===7)add('双腿','现货+期货')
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
function dashboard(ui,v){
 var t=String(Math.round(Math.abs(v))),a='',i,j,n=w.nav.length,points=[],out=[],lo=v,hi=v
 for(i=0;i<t.length;i++)a+=((i&&(t.length-i)%3===0)?',':'')+t.charAt(i)
 ui.total=(v<0?'-':'')+'¥'+a
 ui.big=a.length>11?23:a.length>8?29:37
 var r=Math.round((v/w.start-1)*10000),f=Math.abs(r)%100
 ui.gain=(r<0?'-':r>0?'+':'')+Math.floor(Math.abs(r)/100)+'.'+(f<10?'0':'')+f+'%'
 ui.ink=color(r)
 ui.note=msg||w.notice||''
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
  out.push({y:(4+10*Math.min(points[i],points[i+1]))+'%',h:(7+10*Math.abs(d))+'%',src:'/common/fin/s'+(d+8)+'.png'})
 }
 ui.spark=out
}
function draw(ui){
 var i,j,x,p,a,c,s=w?w.sel:0,v=w?E.balance(w):0,title='Capital',hint=w?'净值 '+num(v)+'   '+pct(100*(v/w.start-1)):'本地世界 · 选择空位开始'
 items=[]
 ui.lobby=page==='slots'
 ui.chart=page==='chart'||page==='nav'
 ui.bg='#000000';ui.accent=theme?'#ffcb72':'#70d2b2'
 ui.overview=page==='home'&&!offset
 if(ui.overview)dashboard(ui,v)
 else ui.spark=[]
 ui.rh=dense&&!ui.lobby?'15%':'18%';ui.font=dense?16:18
 ui.time=w?day(w.t)+' '+['00','06','12','18'][w.t%4]+(running?' ›':' II'):'OFFLINE'
 var labels=menu0(ui,title,hint)
 title=labels[0];hint=labels[1]
 var size=dense?6:5
 if(offset>=items.length)offset=0
 ui.title=title;ui.hint=msg||hint;msg=''
 var visible=items.slice(offset,offset+size)
 for(i=0;i<visible.length;i++)analytics.decorate(visible[i],page,theme,E)
 ui.rows=visible
 ui.backIcon='/common/fin/'+(page==='home'||page==='slots'?'logo':'back')+'.png'
 ui.left=offset?'上一页':page==='slots'?'指南':page==='home'||page==='time'||page==='calendar'?'推进':page==='trade'||page==='preview'||page==='new'?'取消':w?'时间':'世界'
 ui.middle=page==='home'?'时间':page==='slots'?'刷新':w?'主页':'返回'
 ui.right=offset+size<items.length?'下一页':offset?'第一页':page==='slots'||page==='help'&&!w?'词典':!w?'指南':page==='portfolio'?'持仓':'组合'
 if(ui.chart)analytics.plot(ui,w,page,style,span,color)
 ui.nav=[{t:ui.left,c:'#eeeeee'},{t:ui.middle,c:ui.accent},{t:ui.right,c:'#eeeeee'}]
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
 else adjustAccount(k)
}
function adjustAccount(k){
 if(k==='amount')amount=amount>=10000?10:amount*10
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
 if(a==='send'){msg=E.submit(w,o);if(msg.indexOf('拒单')===0)return prevPage(ui);return root(ui,'home')}
 if(a==='cancel'){w.orders.splice(n,1);msg='已撤销'}
 if(a==='move')msg=E.transfer(w,from,to,amount)?'转账成功':'余额不足或账户相同'
 if(a==='loan')msg=E.loan(w,n?amount:-amount,n===2)?'债务已更新':'超出额度或余额不足'
 if(a==='bot'||a==='edit'){
 if(a==='bot'&&w.bots.length>=3){msg='策略已满';return draw(ui)}
 selected=a==='bot'?-1:n;b=selected<0?E.bot(w,w.sel,0):w.bots[n];return go(ui,'bot')
 }
 if(a==='enable'){w.bots.push(b);msg='策略已启用';return root(ui,'home')}
 if(a==='toggle'||a==='remove'){
 if(a==='toggle')b.active=1-b.active
 if(!b.active||a==='remove')for(i=w.orders.length-1;i>=0;i--)if(w.orders[i].bot===b.id)w.orders.splice(i,1)
 }
 if(a==='remove'){for(i=0;i<w.pos.length;i++)if(w.pos[i].bot===b.id)w.pos[i].bot=0;w.bots.splice(selected,1);return prevPage(ui)}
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
 if(a==='catch'&&backlog)return play(ui,Math.min(120,backlog),1)
 if(a==='skip'){backlog=0;return root(ui,'home')}
 draw(ui)
}
export default {
 data:{overview:false,spark:[],total:'',gain:'',big:36,ink:'#70d2b2',note:'',lobby:true,backIcon:'/common/fin/logo.png',nav:[],title:'Capital',hint:'正在加载',time:'',rows:[],bars:[],bg:'#000000',panel:'#102238',accent:'#6bf2cf',font:18,rh:"18%",left:'',middle:'',right:'',chart:false,line:true,interval:'',styleName:''},
 onInit:function(){E=$app.engine();vault=$app.saves();analytics=$app.analytics();readSlots(this)},
 onShow:function(){
 hidden=false
 if(hiddenAt&&w&&w.offline&&!locked){backlog+=Math.max(0,Math.floor((Date.now()-hiddenAt)/60000));if(backlog&&!w.bankrupt)go(this,'catchup')}
 hiddenAt=0;if(!locked)draw(this)
 },
 onHide:function(){hiddenAt=Date.now();hidden=true;stop();if(sim){sim=null;locked=false}if(w&&!locked)save(this,id,false)},
 onDestroy:function(){hidden=true;stop();sim=null},
 hub:function(){if(!locked){stop();go(this,'hub')}},
 quotes:function(){if(!locked)action(this,{a:'market',n:0})},
 assets:function(){if(!locked){stop();go(this,'portfolio')}},
 up:function(){if(page!=='slots'&&page!=='home')this.back()},
 jump:function(i){
 if(locked)return
 i=Number(i)
 if(page==='slots'){if(i===1)readSlots(this);else go(this,i===0?'help':'dict');return}
 if(i===1&&this.middle==='主页')return this.home()
 if(i===2&&(this.right==='组合'||this.right==='持仓')){stop();return root(this,this.right==='组合'?'portfolio':'positions')}
 if(i===0)this.prev();else if(i===1)this.back();else this.next()
 },
 choose:function(j){if(!locked&&items[offset+Number(j)])action(this,items[offset+Number(j)])},
 home:function(){if(!locked){stop();root(this,w?w.bankrupt?'broke':'home':'slots')}},
 clock:function(){if(!locked&&w&&!w.bankrupt&&page!=='trade'&&page!=='preview'&&page!=='new'){if(running){stop();draw(this)}else go(this,'time')}},
 info:function(){if(!locked&&page==='home'){stop();go(this,'risk')}},
 prev:function(){if(locked)return;if(offset){offset=Math.max(0,offset-(dense?6:5));draw(this)}else if(page==='slots')go(this,'help')
 else if(page==='home'||page==='time'||page==='calendar'){stop();tick(this,1)}
 else if(page==='trade'||page==='new')this.back()
 else if(page==='preview'){stack.pop();this.back()}
 else if(!w||page==='broke')this.home()
 else this.clock()},
 next:function(){if(locked)return;var n=dense?6:5;if(offset+n<items.length){offset+=n;draw(this)}else if(offset){offset=0;draw(this)}else if(page==='slots')readSlots(this);else if(w)this.home();else root(this,page==='help'?'dict':'help')},
 back:function(){if(locked)return;stop();if(page==='broke')return;if(page==='home')go(this,'time');else if(page==='slots')go(this,'dict');else prevPage(this)},
 styleChart:function(){if(!locked){style=(style+1)%3;if(style===1&&span===1)span=4;draw(this)}},
 period:function(){if(!locked){span=span===4?1:span*2;draw(this)}},
 advance:function(){if(!locked)tick(this,1)}
}
