import file from '@system.file'
import storage from '@system.storage'
function hash(s){
 var h=7
 for(var i=0;i<s.length;i++)h=(31*h+s.charCodeAt(i))%2147483647
 return h
}
function path(id,b,n){return 'internal://app/c'+id+'_'+b+'_'+n}
// Discover committed generations even if the separate storage key disappeared.
// Slot four uses short ASCII keys and <128 UTF-8 bytes per value.
function piece(b,n,i){return 'capB'+b+'p'+n+'s'+i}
function readParts(b,n,cb){
 var text='',i=0
 function more(){
  if(i>=48)return cb(null)
  storage.get({key:piece(b,n,i++),default:'',fail:function(){cb(null)},success:function(x){
   if(x&&typeof x==='object')x=x.value
   if(!x)return cb('')
   text+=x.slice(1)
   if(x.charAt(0)==='.')cb(text)
   else if(x.charAt(0)==='+')more()
   else cb(null)
  }})
 }
 more()
}
function writePart(id,b,n,text,ok,bad,active){
 if(id!==4)return file.writeText({uri:path(id,b,n),text:text,fail:bad,success:ok})
 var i=0,start=0
 function more(){
  if(!active())return
  var end=Math.min(start+116,text.length)
  while(bytes(text.slice(start,end))>120)end-=8
  if(i>=48)return bad()
  var last=end===text.length,value=(last?'.':'+')+text.slice(start,end)
  start=end
  storage.set({key:piece(b,n,i++),value:value,fail:bad,success:last?ok:more})
 }
 more()
}
function readFile(id,b,n,cb){
 if(id!==4&&typeof file.access==='function'&&typeof setTimeout==='function'){
  setTimeout(function(){readNow(id,b,n,cb)},10)
 }else readNow(id,b,n,cb)
}
function readNow(id,b,n,cb){
 if(id===4)return readParts(b,n,cb)
 function fail(){cb(null)}
 var uri=path(id,b,n)
 function fetchText(){
 try{file.readText({uri:uri,fail:fail,success:function(r){
  cb(typeof r==='string'?r:r&&r.text||null)
 }})}catch(e){fail()}
 }
 if(n===18&&typeof file.access==='function'){
  try{return file.access({uri:uri,success:fetchText,fail:function(msg,code){
   if(Number(code)===301)cb('')
   else fetchText()
  }})}catch(e){}
 }
 fetchText()
}
function head(id,cb){
 var best='',seq=0,legacy='',fault=false,empty=0
 function probe(b){
  if(b===2){
   if(best)return cb(best,seq)
   if(id===4)return cb(fault?null:legacy,seq)
   if(empty===2)return cb('',0)
   function fallback(){cb(legacy||null,0)}
   try{storage.get({key:'capital'+id,default:'',fail:fallback,success:function(s){
    if(s&&typeof s==='object')s=s.value
    cb(typeof s==='string'&&(s.charAt(0)==='0'||s.charAt(0)==='1')&&s.charAt(1)==='D'&&Number(s.slice(2))>0?s:legacy,0)
   }})}catch(e){fallback()}
   return
  }
  readFile(id,b,18,function(s){
   var a
   if(s==='')empty++
   if(s){try{a=JSON.parse(s)}catch(e){a=null}}
   if(a&&a.length===20&&a[18]>seq&&a[19]>0){best=b+'D'+a[19];seq=a[18]}
   if(a&&a.length===18)legacy=b+'备份'
   if(id===4&&(s===null||s&&!a))fault=true
   probe(b+1)
  })
 }
 probe(0)
}
function bytes(s){
 var n=0
 for(var i=0;i<s.length;i++){var k=s.charCodeAt(i);n+=k<128?1:k<2048?2:3}
 return n
}
var keys=['a','h','pos','orders','log','bots','nav']
function part(w,n){
 if(n<8)return w.a.slice(n*6,n*6+6)
 if(n<12)return w.h.slice((n-8)*16,(n-7)*16)
 if(n<17)return w[keys[n-10]]
 var x={}
 for(var k in w)if(keys.indexOf(k)<0&&k!=='bank'&&k!=='slot')x[k]=w[k]
 return x
}
// A single writer per application. Freeze individual v2 shards before any
// asynchronous call. The next autosave uses the latest live state when dequeued.
var writing=false,waiting=null,statuses=[],expiry=0,expire=null
function status(id){
 if(expire&&Date.now()>expiry)expire()
 return statuses[id]
}
function save(id,w,done,automatic,copy){
 if(!id)return done(false)
 status(id)
 if(writing){
  if(waiting&&!waiting[3])return done(false)
  statuses[id]="保存中"
  waiting=[id,w,done,automatic,copy]
  return
 }
 writing=true
 statuses[id]="保存中"
 var data=[],check=[],n=0,b,day=1+Math.floor(w.t/4),ended=false
 var watch=null,phase="索引"
 function arm(){
  expiry=Date.now()+4500;expire=bad
  if(typeof setTimeout==='function'){
   if(watch!==null)clearTimeout(watch)
   watch=setTimeout(bad,4500)
  }
 }
 function active(){return !ended}
 function finish(ok){
  if(ended)return
  if(watch!==null)clearTimeout(watch)
  ended=true
  data=null
  var q=waiting
  waiting=null;writing=false;expire=null
  statuses[id]=ok?"已保存":phase+"失败"
  if(ok&&!copy){w.slot=id;w.bank=b}
  if(q)save(q[0],q[1],q[2],q[3],q[4])
  done(ok)
 }
 function bad(){finish(false)}
 function next(){
  if(ended)return
  try{
   phase="写入"+n;arm()
   writePart(id,b,n,data[n],function(){
    if(ended)return
    phase="校验"+n;arm()
    readFile(id,b,n,function(text){
     if(ended)return
     if(text!==data[n])return bad()
     data[n]=null
     if(++n<19){
      if(id!==4&&typeof file.access==='function'&&typeof setTimeout==='function')setTimeout(next,10)
      else next()
      return
     }
     // The verified manifest is authoritative. Keep a legacy hint when available.
     if(id!==4)try{storage.set({key:'capital'+id,value:b+'D'+day,fail:function(){},success:function(){}})}catch(e){}
     finish(true)
    })
   },bad,active)
  }catch(e){bad()}
 }
 try{
  for(var i=0;i<18;i++){
   var str=JSON.stringify(part(w,i))
   if(bytes(str)>4000)return bad()
   data.push(str);check.push(hash(str))
  }
  arm()
  head(id,function(s,seq){
   if(ended)return
   check.push(seq+1,day);data.push(JSON.stringify(check))
   if(s===null||copy&&s)return bad()
   b=id===w.slot?1-w.bank:s?1-Number(s.charAt(0)):0
   next()
  })
 }catch(err){bad()}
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
 readFile(id,b,n,function(text){
 if(!text)return bad()
 try{
 if(n!==18&&hash(text)!==check[n])return bad()
 var x=JSON.parse(text)
 if(n===18){check=x;if(x.length!==18&&x.length!==20)return bad();n=0}
 else{
 if(n<12){var arr=n<8?w.a:w.h;for(var j=0;j<x.length;j++)arr.push(x[j])}
 else if(n<17)w[keys[n-10]]=x
 else{for(var k in x)w[k]=x[k];if(!migrate(w))return bad();w.bank=b;w.slot=id;w.notice=b===first?'读档成功':'已恢复备份'}
 n++
 }
 }catch(e){return bad()}
 if(n===18)done(w);else next()
 })
 }
 next()
 }
 read(first)
 })
}
export default {status:status,save:save,load:load,head:head,migrate:migrate}
