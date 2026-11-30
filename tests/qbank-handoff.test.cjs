const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/background.js'),'utf8');
const draft={version:1,name:'计算机网络',source:'学习通',questions:[{type:'judgment',question:'测试',answer:false}]};
function fixture({allowed=true,origin='https://qbank.junpgle.me'}={}){
 const calls=[],store=new Map();
 let listener;
 const popup='chrome-extension://test/popup.html';
 const chrome={
  runtime:{id:'test',getURL:()=>popup,onMessage:{addListener:fn=>{listener=fn;}}},
  permissions:{contains:async()=>allowed},
  tabs:{
   create:async x=>{calls.push(['create',x]);return {id:1};},
   get:async()=>({status:'complete',url:origin+'/'}),
   update:async(id,x)=>{calls.push(['update',x]);},
   reload:async()=>{calls.push(['reload']);},
   remove:async()=>{calls.push(['remove']);}
  },
  scripting:{executeScript:async({func,args})=>{calls.push(['inject']);return [{result:func(...args)}];}}
 };
 const window={};window.top=window;
 vm.runInNewContext(src,{chrome,TextEncoder,Date,URL,setTimeout,window,location:{origin},sessionStorage:{setItem:(k,v)=>store.set(k,v)}});
 const call=(message,sender={id:'test',url:popup})=>new Promise(resolve=>{if(listener(message,sender,resolve)===false)resolve(false);});
 return {call,calls,store};
}
test('主动授权后向独立 Qbank 标签页交接，不包含题目 URL 参数',async()=>{
 const f=fixture();
 const r=await f.call({type:'qbank-contribution',draft});
 assert.equal(r.success,true);
 assert.equal(f.calls[0][1].active,false);
 assert.equal(f.calls[0][1].url,'https://qbank.junpgle.me/#/?view=bank-square&contribute=extension');
 assert.equal(JSON.parse(f.store.get('qbank_extension_contribution_v1')).questions[0].answer,false);
 assert.equal(f.calls.at(-1)[1].active,true);
});
test('拒绝未授权、非本扩展消息及空题库',async()=>{
 const f=fixture({allowed:false});
 assert.equal((await f.call({type:'qbank-contribution',draft})).success,false);
 assert.equal(f.calls.length,0);
 assert.equal(await f.call({type:'qbank-contribution',draft},{id:'other',url:'https://example.com'}),false);
 assert.equal((await f.call({type:'qbank-contribution',draft:{...draft,questions:[]}})).success,false);
});
