// 只在用户主动授权后，将草稿交接给新开的 Qbank 标签页。
const origin="https://qbank.junpgle.me";
const url=origin+"/#/?view=bank-square&contribute=extension";
const permission={origins:[origin+"/*"]};
async function handoff(draft){
 if(!draft||draft.version!==1||!Array.isArray(draft.questions)||!draft.questions.length||draft.questions.length>1500||new TextEncoder().encode(JSON.stringify(draft)).length>750000)throw Error("投稿草稿无效或过大");
 if(!await chrome.permissions.contains(permission))throw Error("尚未授权 Qbank 站点访问");
 const tab=await chrome.tabs.create({url,active:false});
 try{
  const deadline=Date.now()+20000;
  while(Date.now()<deadline){
   const current=await chrome.tabs.get(tab.id);
   if(current.status==="complete"&&current.url?.startsWith(origin+"/"))break;
   await new Promise(resolve=>setTimeout(resolve,250));
  }
  const current=await chrome.tabs.get(tab.id);
  if(current.status!=="complete"||new URL(current.url).origin!==origin)throw Error("Qbank 页面加载失败或发生跳转");
  const result=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[draft,origin],func:(data,expectedOrigin)=>{
   if(location.origin!==expectedOrigin||window.top!==window)throw Error("目标站点不匹配");
   sessionStorage.setItem("qbank_extension_contribution_v1",JSON.stringify({...data,receivedAt:Date.now()}));return true;
  }});
  if(result[0]?.result!==true)throw Error("未确认草稿接收");
  await chrome.tabs.update(tab.id,{url});await chrome.tabs.reload(tab.id);
  await chrome.tabs.update(tab.id,{active:true});return {success:true};
 }catch(error){try{await chrome.tabs.remove(tab.id);}catch{}throw error;}
}
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
 if(sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("popup.html")||message?.type!=="qbank-contribution")return false;
 handoff(message.draft).then(sendResponse,error=>sendResponse({success:false,error:error.message||"无法打开投稿页"}));return true;
});
