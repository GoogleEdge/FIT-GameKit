import file from '@system.file'
import storage from '@system.storage'
function hash(s){
 var h=7
 for(var i=0;i<s.length;i++)h=(31*h+s.charCodeAt(i))%2147483647
 return h
}
function path(id,b,n){return 'internal://app/c'+id+'_'+b+'_'+n}
function head(id,cb){storage.get({key:'capital'+id,default:'',success:function(s){cb(s||'')},fail:function(){cb(null)}})}
var keys=['a','h','pos','orders','log','bots','nav']
function part(w,n){
 if(n<8)return w.a.slice(n*6,n*6+6)
 if(n<12)return w.h.slice((n-8)*16,(n-7)*16)
 if(n<17)return w[keys[n-10]]
 var x={}
 for(var k in w)if(keys.indexOf(k)<0&&k!=='bank'&&k!=='slot')x[k]=w[k]
 return x
}
function save(id,w,done){
 head(id,function(s){
 if(s===null)return done(false)
 var b=id===w.slot?1-w.bank:s?1-Number(s.charAt(0)):0,n=0,check=[]
 function bad(){done(false)}
 function next(){
 if(n===19){
 storage.set({key:'capital'+id,value:b+'D'+(1+Math.floor(w.t/4)),fail:bad,success:function(){w.slot=id;w.bank=b;done(true)}})
 return
 }
 var str=JSON.stringify(n===18?check:part(w,n))
 if(str.length>3900)return bad()
 check.push(hash(str))
 file.writeText({uri:path(id,b,n),text:str,fail:bad,success:function(){n++;next()}})
 }
 next()
 })
}
function migrate(w){
 if(w.v===1){w.v=2;w.records=[];w.badge=0}
 return w.v===2&&w.a.length===48&&w.cash.length===5&&w.h.length<=64&&w.pos.length<=16&&w.orders.length<=12&&w.bots.length<=3&&w.c.length===3&&w.sel>=0&&w.sel<48&&w.rng>0
}
function load(id,done){
 head(id,function(s){
 if(!s)return done(null)
 var first=Number(s.charAt(0))
 function read(b){
 var n=18,w={a:[],h:[]},check
 function bad(){w=null;if(first===b)read(1-b);else done(null)}
 function next(){
 file.readText({uri:path(id,b,n),fail:bad,success:function(res){
 try{
 if(n!==18&&hash(res.text)!==check[n])return bad()
 var x=JSON.parse(res.text)
 if(n===18){check=x;if(x.length!==18)return bad();n=0}
 else{
 if(n<12){var arr=n<8?w.a:w.h;for(var j=0;j<x.length;j++)arr.push(x[j])}
 else if(n<17)w[keys[n-10]]=x
 else{for(var k in x)w[k]=x[k];if(!migrate(w))return bad();w.bank=b;w.slot=id;w.notice=b===first?'读档成功':'已恢复备份'}
 n++
 }
 }catch(e){return bad()}
 if(n===18)done(w);else next()
 }})
 }
 next()
 }
 read(first)
 })
}
export default {save:save,load:load,head:head,migrate:migrate}
