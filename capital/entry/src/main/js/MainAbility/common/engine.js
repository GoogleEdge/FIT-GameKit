// One tick = one six-hour auction. All cash balances use the same clearing unit.
var abs=Math.abs,min=Math.min,max=Math.max,floor=Math.floor
function cut(x,a,b){return min(b,max(a,x))}
function r(x){return Math.round(x*10000)/10000}
function rand(w){w.rng=w.rng*16807%2147483647;return w.rng/2147483647}
function noise(w){return rand(w)+rand(w)-1}
function push(a,x,n){a.push(x);if(a.length>n)a.shift()}
function kind(i){return i<18?0:i<24?1:i<27?2:i<33?3:i<42?4:5}
function name(w,i){return ['EQ','CO','FX','RM','BD','ET'][kind(i)]+(i+10)+'-'+w.a[i].id}
function asset(w,i){
 var k=kind(i),p=k===4?100:r(20+rand(w)*130)
 return {id:++w.seq,p:p,f:p,anchor:p,m:0,v:100,left:100,day:p,e:r(3+rand(w)*6),end:k===4?w.t+120+4*floor(rand(w)*90):0,halt:0}
}
function world(seed,mode,diff,start,scene){
 var w={v:2,t:0,rng:seed,seed:seed,mode:mode,diff:diff,scene:scene,start:start,seq:seed%89,
 cash:[start*.2,start*.4,start*.2,start*.1,start*.1],debt:0,pledge:0,real:0,fees:0,trades:0,peak:start,dd:0,
 nav:[start],a:[],c:[],industry:[0,0,0],pos:[],orders:[],bots:[],news:[],log:[],past:[],fav:[],sel:0,h:[],
 vol:[65,100,135,180][diff],fee:[3,8,12,20][diff],crisis:5+diff*5,lev:[2,3,5,8][diff],target:125,
 notice:'',alarm:0,offline:0,won:0,bankrupt:0,uid:0,limit:10,stamp:0,records:[],badge:0}
 for(var j=0;j<3;j++)w.c.push({g:r(2+j+noise(w)),inf:r(2+noise(w)),rate:2+j,job:5,shock:0,exp:2})
 for(var i=0;i<48;i++)w.a.push(asset(w,i))
 if(mode===2){
 if(scene===0)event(w,2,0)
 if(scene===1)w.c[0].inf=14
 if(scene===2){w.debt=start*.65;w.cash[0]+=w.debt}
 if(scene===3)event(w,7,0)
 if(scene===5)w.target=105
 }
 return w
}
function open(w,i){
 var d=floor(w.t/4),k=kind(i),s=(w.t+i%3)%4
 return w.t>=w.a[i].halt&&(k===1||(d%7<5&&d%90!==59&&(k===2||s<2||(k===3&&s===2))))
}
function event(w,n,j){
 var c=w.c[j],before=n?c.shock:c.rate,x=[-1,2,-7,-3,4,2,-4,6,-10][n]
 if(n===0)c.rate=cut(c.rate+.5,0,20)
 if(n===5)w.a[j].halt=w.t+5
 c.shock=cut(c.shock+x,-15,12)
 w.c[(j+1)%3].shock+=x*.25
 w.industry[j]=cut(w.industry[j]+x,-10,10)
 push(w.news,[w.t,n,j,r(before),r(n?c.shock:c.rate)],8);w.alarm=1;w.notice='经济快讯 · '+['加息','财政刺激','信贷危机','贸易摩擦','技术突破','停牌','灾害','泡沫','黑天鹅'][n]
}
function macro(w){
 for(var j=0;j<3;j++){
 var c=w.c[j],z=w.c[(j+1)%3]
 c.g=r(cut(.83*c.g+.17*(2+j)+.06*(z.g-c.g)+.18*c.shock-.09*(c.rate-3)+noise(w),-12,12))
 c.inf=r(cut(.91*c.inf+.09*(c.g+1)-.08*(c.rate-2)+noise(w)*.4,-3,18))
 c.job=r(cut(.9*c.job+.1*(7-c.g),2,22))
 c.exp=r(.8*c.exp+.2*c.g);c.shock=r(c.shock*.74)
 w.industry[j]=r(.88*w.industry[j]+noise(w))
 if(w.t%28===0)c.rate=r(cut(c.rate+.16*(c.inf-2)+.08*(c.g-2),0,18))
 }
 if(w.t%28===0){var code=floor(rand(w)*8);event(w,rand(w)*100<w.crisis?2:code>=2?code+1:code,floor(rand(w)*3))}
}
function move(w,i){
 var a=w.a[i],k=kind(i),c=w.c[i%3],s=w.industry[floor(i/3)%3],old=a.p
 if(w.t%4===0){
 a.day=old
 a.e=r(cut(a.e*(1+(c.g-c.rate+s+c.shock+noise(w)*5)/1500),.2,50))
 var f=a.e*110/(6+c.rate)
 if(k===1)f=a.anchor*(.5+a.e/10)
 if(k===2)f=a.anchor*(1+(c.rate-c.inf-w.c[(i+1)%3].rate+w.c[(i+1)%3].inf)/60)
 if(k===3)f=a.anchor*(1+(s+c.g)/40)
 if(k===4)f=100+(a.e-c.rate)*(a.end-w.t)/1460
 if(k===5)f=(w.a[i-42].p+w.a[i-36].p+w.a[i-30].p)/3
 a.f=r(max(.1,f))
 }
 if(!open(w,i)){a.left=0;a.v=0;a.m=0;return}
 var beta=k===4?0.12:k===2?0.35:k===1?2:1
 var shock=(c.g-c.exp+c.shock+s*.5+(c.inf-c.rate)*.3)/1000
 var sigma=.018*w.vol/100*(1+abs(c.shock)/8)*(a.v===0?1.4:1)
 var delta=beta*(noise(w)*sigma+shock)+.23*a.m+cut((a.f/old-1)*.024,-.02,.02)
 var p=cut(old*(1+cut(delta,-.35,.35)),.05,100000)
 if(k===0)p=cut(p,a.day*(1-w.limit/100),a.day*(1+w.limit/100))
 a.p=r(p);a.m=r(a.p/old-1)
 a.v=5+floor((rand(w)*80+abs(a.m)*600)/(1+abs(c.shock)/5));a.left=a.v
}
function quote(w,o){
 var a=w.a[o.i],left=max(0,o.end-w.t)/1460
 if(!o.k)return a.p
 if(o.k===1)return r(a.p*(1+w.c[o.i%3].rate*left/100))
 return r(max(0,(a.p-o.strike)*(o.k===2?1:-1))+a.p*.14*Math.sqrt(left))
}
function account(o){return o.k?3:o.l>1||o.short?2:1}
function pnl(w,p){return (quote(w,p)-p.price)*p.q}
function balance(w,b){
 var total=b===undefined?-w.debt:0
 for(var i=0;i<5;i++)if(b===undefined||i===b)total+=w.cash[i]
 for(i=0;i<w.pos.length;i++){var p=w.pos[i];if(b===undefined||b===p.b)total+=p.margin+pnl(w,p)}
 return r(total)
}
function credit(w){return cut(floor(60+min(30,w.trades)-w.dd*.5-w.debt/w.start*25),0,100)}
function transfer(w,a,b,x){
 if(x<=0||a===b||x>w.cash[a]-(a===4?w.pledge:0)||w.bankrupt)return false
 for(var j=0;j<w.pos.length;j++)if(w.pos[j].b===a&&!w.pos[j].iso&&balance(w,a)-x<maintenance(w,a))return false
 w.cash[a]-=x;w.cash[b]+=x;return true
}
function loan(w,x,secured){
 if(x<0){x=min(-x,w.debt,w.cash[0]);if(x<=0)return false
 w.pledge*=1-x/w.debt;w.debt-=x;w.cash[0]-=x;return true}
 if(w.bankrupt||x<=0||w.debt+x>w.start*credit(w)/200+(secured?w.cash[4]*.7:0)||secured&&x*1.4>w.cash[4]-w.pledge)return false
 if(secured)w.pledge+=x*1.4
 w.cash[0]+=x;w.debt+=x;return true
}
function ticket(w,i){return {i:i,k:0,end:w.t+120,strike:w.a[i].p,l:1,short:0,q:1,iso:0,type:0,trigger:w.a[i].p,limit:w.a[i].p,trail:5,ext:w.a[i].p,armed:0,close:0,bot:0}}
function find(w,id){for(var i=0;i<w.pos.length;i++)if(w.pos[i].id===id)return w.pos[i];return null}
function exit(w,p){
 var o=ticket(w,p.i);o.close=p.id;o.l=p.l;o.iso=p.iso;o.q=abs(p.q);o.short=p.q>0?1:0;o.k=p.k;o.end=p.end;o.strike=p.strike;o.bot=p.bot
 o.trigger=o.ext=o.limit=quote(w,p);return o
}
function risk(w,o){
 var px=quote(w,o),n=min(o.q,w.a[o.i].left),side=o.short?-1:1
 var depth=max(1,w.a[o.i].v),price=r(px*(1+side*(.0005+.03/depth+.002*n/depth)))
 var fee=r(n*price*w.fee/10000)
 return {price:price,fee:fee,n:n,cost:r(n*(o.short&&o.k>=2?w.a[o.i].p:price)/o.l)}
}
function triggered(o,px){
 var d=o.short?-1:1,t=o.type
 if(t===0)return true
 if(t===1)return d*(px-o.limit)<=0
 if(t===2)return d*(px-o.trigger)>=0
 if(t===3)return d*(px-o.trigger)<=0
 if(t===4){if(d*(px-o.trigger)>=0)o.armed=1;return o.armed&&d*(px-o.limit)<=0}
 if(t===5){o.ext=o.short?max(o.ext,px):min(o.ext,px);return d*(px-o.ext)>=o.ext*o.trail/100}
 if(t===6){if(!o.armed)o.armed=d*(px-o.trigger)>=0?1:d*(px-o.limit)<=0?2:0;return o.armed}
 return px>=o.trigger
}
function record(w,p,x){
 w.real+=x
 for(var j=0;j<w.bots.length;j++)if(w.bots[j].id===p.bot)w.bots[j].gain+=x
}
function close(w,p,n,price,fee,why){
 var ratio=n/abs(p.q),x=(price-p.price)*p.q*ratio-fee
 w.cash[p.b]+=p.margin*ratio+x;record(w,p,x)
 p.margin*=1-ratio;p.q+=(p.q>0?-n:n)
 if(!p.q)w.pos.splice(w.pos.indexOf(p),1)
 w.notice=why+' '+name(w,p.i);push(w.log,[w.t,w.notice,r(x)],10)
}
function fill(w,o){
 var a=w.a[o.i],p=o.close?find(w,o.close):null
 if(o.close&&!p||o.k&&o.end<=w.t||w.bankrupt)return -1
 if(!open(w,o.i)||!a.left||!triggered(o,quote(w,o)))return 0
 if(p)o.q=min(o.q,abs(p.q))
 var z=risk(w,o),b=account(o),n=z.n
 if((o.type===1||o.type===4||o.type===6&&o.armed===2)&&(o.short?-1:1)*(z.price-o.limit)>0)return 0
 if(p){
 if(o.bot&&!p.bot)p.bot=o.bot
 close(w,p,n,z.price,z.fee,'平仓')
 }
 else{
 if(w.pos.length>=16||z.cost+z.fee>w.cash[b]||o.l>w.lev||w.mode===1&&b>1&&(w.trades<4||credit(w)<55||balance(w)<w.start*.9))return -1
 w.cash[b]-=z.cost+z.fee;record(w,o,-z.fee)
 w.pos.push({id:++w.uid,i:o.i,k:o.k,end:o.end,strike:o.strike,q:n*(o.short?-1:1),l:o.l,b:b,iso:o.iso,price:z.price,margin:z.cost,bot:o.bot})
 w.notice='成交 '+name(w,o.i);push(w.log,[w.t,w.notice,z.price],10)
 }
 w.fees+=z.fee;w.trades++;o.q-=n;a.left-=n
 if(o.q)w.notice='部分成交 · 余'+o.q
 return o.q?0:1
}
function submit(w,o){
 if(w.orders.length>=12||o.q<=0||w.bankrupt)return '订单不可用'
 w.notice=''
 var status=fill(w,o)
 if(status<0)return '拒单 · 余额/权限/仓位'
 if(!status){w.orders.push(o);return w.notice.indexOf('部分')===0?w.notice:'已挂单'}
 return w.notice
}
function maintenance(w,b){
 var n=0
 for(var j=0;j<w.pos.length;j++){var p=w.pos[j];if(p.b===b)n+=p.iso?max(0,p.margin+pnl(w,p)):p.margin*.4}
 return n
}
function settle(w,riskOnly){
 var j,p
 for(j=w.pos.length-1;j>=0;j--){
 p=w.pos[j]
 if(p.k&&p.end<=w.t){close(w,p,abs(p.q),quote(w,p),0,'到期');continue}
 if(!riskOnly&&w.t%4===0){
 var rate=w.c[p.i%3].rate,base=p.price*abs(p.q)
 var fee=(max(0,base-p.margin)*(rate+2)+(p.q<0?base*2:0)+(p.k===1?base*.5:0))/36500
 var income=p.k?0:kind(p.i)===4?100*w.a[p.i].e:kind(p.i)===0&&w.t%360===0?365*w.a[p.i].e*5:kind(p.i)===5?-.6*w.a[p.i].p:0
 var x=income*p.q/36500-fee
 w.cash[p.b]+=x;record(w,p,x)
 }
 if(p.b>1&&p.margin+pnl(w,p)<p.margin*.6)w.notice='保证金预警'
 if(p.b>1&&p.iso&&p.margin+pnl(w,p)<=p.margin*.4){close(w,p,abs(p.q),quote(w,p),0,'逐仓强平');w.alarm=1}
 }
 for(var b=2;b<=3;b++)if(balance(w,b)<maintenance(w,b)){
 for(j=w.pos.length-1;j>=0;j--){p=w.pos[j];if(p.b===b&&!p.iso){close(w,p,abs(p.q),quote(w,p),0,'全仓强平');w.alarm=1}}
 }
 if(balance(w)<=0){w.bankrupt=1;w.alarm=1;w.notice='资不抵债';w.orders=[];while(w.pos.length){p=w.pos[0];close(w,p,abs(p.q),quote(w,p),0,'清算')}}
}
function change(w,i,n){
 var a=w.a[i],j,p
 if(n===0||n===1){
 var factor=n===0?2:1
 if(n===1){a.f*=.91;a.e*=.91}
 else{
 a.p/=2;a.f/=2;a.day/=2;a.e/=2
 for(j=0;j<w.pos.length;j++){p=w.pos[j];if(p.i===i){p.q*=2;p.price/=2;p.strike/=2}}
 for(j=0;j<w.orders.length;j++){p=w.orders[j];if(p.i===i){p.q*=2;p.strike/=2;p.ext/=2;p.limit/=2;p.trigger/=2}}
 for(j=0;j<w.bots.length;j++)if(w.bots[j].i===i)w.bots[j].ref/=factor
 }
 }else{
 a.p=n===2?a.p*1.12:n===3?a.p*.08:n===4?100:n===6?a.p:a.f
 for(j=w.pos.length-1;j>=0;j--){p=w.pos[j];if(p.i===i)close(w,p,abs(p.q),quote(w,p),0,'兑付')}
 for(j=w.orders.length-1;j>=0;j--)if(w.orders[j].i===i)w.orders.splice(j,1)
 for(j=w.bots.length-1;j>=0;j--)if(w.bots[j].i===i)w.bots.splice(j,1)
 w.a[i]=asset(w,i)
 }
 push(w.past,[w.t,i,a.id,n,r(a.p)],8)
 if(w.sel===i)w.h=[]
 if(n>=2){var ix=w.fav.indexOf(i);if(ix>=0)w.fav.splice(ix,1)}
}
function bot(w,i,type){return {id:++w.uid,i:i,type:type,ref:w.a[i].p,active:1,last:-28,gain:0,cap:10,threshold:2,op:0,logic:0,act:0,second:0}}
// Paired carry: reserve both legs before submitting. Both use normal prices and fees.
function carry(w,b,p){
 var i=b.i,a=w.a[i],j,z
 if(p){
 var legs=0,expiry=0
 for(j=0;j<w.pos.length;j++)if(w.pos[j].bot===b.id){
 legs++;if(w.pos[j].k)expiry=w.pos[j].end
 }
 if(legs<2||expiry-w.t<=1){
 for(j=w.pos.length-1;j>=0;j--){z=w.pos[j];if(z.bot===b.id)submit(w,exit(w,z))}
 }
 return
 }
 if(a.left<2||w.pos.length>14||w.orders.length>=12||b.cap<2||w.mode===1&&(w.trades<4||credit(w)<55||balance(w)<w.start*.9))return
 var spot=ticket(w,i),future=ticket(w,i)
 spot.bot=future.bot=b.id;future.short=1;future.k=1;future.end=w.t+60
 var buy=risk(w,spot),sell=risk(w,future)
 if((sell.price-buy.price-buy.fee-sell.fee)/a.p*100<b.threshold/10||buy.cost+buy.fee>w.cash[1]||sell.cost+sell.fee>w.cash[3])return
 submit(w,future)
 submit(w,spot)
}
function run(w,b){
 if(!b.active||!open(w,b.i))return
 var a=w.a[b.i],q=0,p=null,j,t=b.type,v=100*(a.p/b.ref-1),m=a.m*100,f=100*(a.f/a.p-1),x=b.threshold
 for(j=0;j<w.orders.length;j++)if(w.orders[j].bot===b.id)return
 for(j=0;j<w.pos.length;j++)if(w.pos[j].bot===b.id){p=w.pos[j];q+=abs(p.q)}
 if(t===7){carry(w,b,p);return}
 if((t===8&&b.act||t===6)&&!p)for(j=0;j<w.pos.length;j++){
 var holding=w.pos[j]
 if(holding.i===b.i&&!holding.bot&&!holding.k&&holding.q>0){p=holding;break}
 }
 var yes=b.op?m<x:m>x,other=b.second?f<0:f>0
 var action=0
 if(t===0)action=w.t%28<4&&w.t-b.last>=28?1:0
 if(t===1)action=v<=-x?1:v>=x?-1:0
 if(t===2)action=q*a.p<balance(w)*.04?1:q*a.p>balance(w)*.06?-1:0
 if(t===3)action=m>x?1:m<0?-1:0
 if(t===4)action=f>15?1:f<0?-1:0
 if(t===5)action=w.news.length&&w.news[w.news.length-1][0]===w.t?(w.c[b.i%3].shock>0?1:-1):0
 if(t===6)action=w.dd>x?-1:0
 if(t===8&&(b.logic?yes||other:yes&&other))action=b.act?-1:1
 if(action===1&&q<b.cap||action===-1&&p){
 var o=action===1?ticket(w,b.i):exit(w,p);o.bot=b.id
 if(submit(w,o).indexOf('拒单')<0){b.ref=a.p;b.last=w.t}
 }
}
function bar(w){
 var a=w.a[w.sel]
 push(w.h,[w.t,a.p,a.v,a.f,a.m,open(w,w.sel)?a.v:0,w.c[w.sel%3].shock,w.news.length&&w.news[w.news.length-1][0]===w.t?1:0,w.c[w.sel%3].rate,a.e],64)
}
function step(w){
 if(w.bankrupt)return
 w.t++;w.alarm=0;w.notice=''
 var i,j
 if(w.t%4===0){
 macro(w)
 w.cash[4]*=1+w.c[0].rate/36500;w.debt*=1+(w.c[0].rate+5)/36500
 }
 for(i=0;i<48;i++){
 move(w,i)
 if(w.a[i].end&&w.a[i].end<=w.t)change(w,i,4)
 }
 if(w.t%80===0){
 j=floor(rand(w)*6)
 change(w,j===5?42+floor(rand(w)*6):j===4?18+floor(rand(w)*6):floor(rand(w)*18),j===4?6:j)
 }
 settle(w)
 for(i=0;i<w.orders.length;)if(fill(w,w.orders[i]))w.orders.splice(i,1);else i++
 bar(w)
 if(!w.bankrupt)for(i=0;i<w.bots.length;i++)run(w,w.bots[i])
 settle(w,true)
 settleRisk(w)
}
function settleRisk(w){
 var value=balance(w)
 w.peak=max(w.peak,value);w.dd=max(w.dd,100*(1-value/w.peak))
 if(w.t%4===0)push(w.nav,value,64)
 w.badge=w.badge|(w.trades?1:0)|(value>=w.start*1.1?2:0)|(w.t>=360?4:0)
 if(w.mode===2&&!w.won&&value>=w.start*w.target/100&&(w.scene!==5||w.dd<10)&&(w.scene!==2||w.debt<=0)){w.won=1;w.notice='挑战达成';w.alarm=1}
}
function replay(w,b){
 var s=world(w.seed,0,w.diff,w.start,0)
 s.fee=w.fee;s.a[b.i].end=0;s.sel=b.i;s.bots=[JSON.parse(JSON.stringify(b))]
 s.bots[0].gain=0;s.bots[0].active=1;s.bots[0].last=-28
 return s
}
function chunk(s,h,start){
 var i=s.sel,b=s.bots[0],a=s.a[i]
 for(var j=start;j<min(start+8,h.length);j++){
 var z=h[j];s.t=z[0];a.p=z[1];a.v=z[2];a.f=z[3];a.m=z[4];a.left=z[5];s.c[i%3].shock=z[6];s.c[i%3].rate=z[8];a.e=z[9];a.halt=a.left?0:s.t+1
 if(z[7])s.news=[[s.t,0,0]]
 if(!j)b.ref=a.p
 if(s.t%4===0)s.cash[4]*=1+s.c[0].rate/36500
 settle(s)
 for(var k=0;k<s.orders.length;)if(fill(s,s.orders[k]))s.orders.splice(k,1);else k++
 if(a.left&&!s.bankrupt)run(s,b);settle(s,true);settleRisk(s)
 }
}
export default {world:world,step:step,open:open,kind:kind,name:name,event:event,change:change,balance:balance,credit:credit,loan:loan,transfer:transfer,ticket:ticket,exit:exit,submit:submit,quote:quote,risk:risk,pnl:pnl,bot:bot,replay:replay,chunk:chunk,settle:settle,bar:bar}
