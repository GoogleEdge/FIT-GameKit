import file from '@system.file'
import storage from '@system.storage'
function hash(s){
 var h=7
 for(var i=0;i<s.length;i++)h=(31*h+s.charCodeAt(i))%2147483647
 return h
}
function path(id,b,n){return 'internal://app/c'+id+'_'+b+'_'+n}
// Discover committed generations even if the separate storage key disappeared.
function readFile(id,b,n,cb){
 function fail(){cb(null)}
 try{file.readText({uri:path(id,b,n),fail:fail,success:function(r){
  cb(typeof r==='string'?r:r&&r.text||null)
 }})}catch(e){fail()}
}
function head(id,cb){
 var best='',seq=0,legacy=''
 function probe(b){
  if(b===2){
   if(best)return cb(best,seq)
   function fallback(){cb(legacy||null,0)}
   try{storage.get({key:'capital'+id,default:'',fail:fallback,success:function(s){
    if(s&&typeof s==='object')s=s.value
    cb(typeof s==='string'&&(s.charAt(0)==='0'||s.charAt(0)==='1')&&s.charAt(1)==='D'&&Number(s.slice(2))>0?s:legacy,0)
   }})}catch(e){fallback()}
   return
  }
  readFile(id,b,18,function(s){
   var a
   if(s){try{a=JSON.parse(s)}catch(e){a=null}}
   if(a&&a.length===20&&a[18]>seq&&a[19]>0){best=b+'D'+a[19];seq=a[18]}
   if(a&&a.length===18)legacy=b+'备份'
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
var writing=false,waiting=null
function save(id,w,done,automatic,copy){
 if(!id)return done(false)
 if(writing){
  if(waiting&&!waiting[3])return done(false)
  waiting=[id,w,done,automatic,copy]
  return
 }
 writing=true
 var data=[],check=[],n=0,b,day=1+Math.floor(w.t/4),ended=false
 function finish(ok){
  if(ended)return
  ended=true
  data=null
  var q=waiting
  waiting=null;writing=false
  if(ok&&!copy){w.slot=id;w.bank=b}
  if(q)save(q[0],q[1],q[2],q[3],q[4])
  done(ok)
 }
 function bad(){finish(false)}
 function next(){
  if(ended)return
  try{
   file.writeText({uri:path(id,b,n),text:data[n],fail:bad,success:function(){
    readFile(id,b,n,function(text){
     if(ended)return
     if(text!==data[n])return bad()
     data[n]=null
     if(++n<19)return next()
     // The verified manifest is authoritative. Keep a legacy hint when available.
     try{storage.set({key:'capital'+id,value:b+'D'+day,fail:function(){},success:function(){}})}catch(e){}
     finish(true)
    })
   }})
  }catch(e){bad()}
 }
 try{
  for(var i=0;i<18;i++){
   var str=JSON.stringify(part(w,i))
   if(bytes(str)>4000)return bad()
   data.push(str);check.push(hash(str))
  }
  head(id,function(s,seq){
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
export default {save:save,load:load,head:head,migrate:migrate}
