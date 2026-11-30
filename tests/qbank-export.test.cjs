const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../src/app.js"), "utf8");
const api = new Function("document", source.replace("\ninit();", "\n") +
  "\nreturn {buildQbankExport,buildQbankContribution,assertQbankPermissionDeclared,requestQbankPermission};")({querySelector:()=>null,querySelectorAll:()=>[]});

function regression(api,assert){
 const records=[
 {type:"single",question:"单选",options:["A.甲","B.乙"],answer:["B.乙"]},
 {type:"multiple",question:"多选",options:["A.A","B.A","C.丙"],answer:["B.A","C.丙"]},
 {type:"judge",question:"正序判断",options:["A.对","B.错"],answer:["B.错"]},
 {type:"judge",question:"逆序判断",options:["A.错误","B.正确"],answer:["A.错误"]},
 {type:"blank",question:"填空",options:[],answer:["甲","乙"]},
 {type:"text",question:"简答",options:[],answer:["甲、乙；丙"],analysis:"解释",tags:["主观题","第一章"]},
 ];
 const {questions,issues}=api.buildQbankExport(records);
 assert.equal(issues.length,0);
 assert.deepEqual(questions.map(q=>q.type),["single","multiple","judgment","judgment","fill","big"]);
 assert.deepEqual(questions.map(q=>q.answer),[[1],[1,2],false,false,"填空1：甲；填空2：乙","甲、乙；丙"]);
 assert.deepEqual(questions[1].options,["A","A","丙"]);
 assert.equal(questions[5].category,"第一章");
 assert.equal(questions[5].explanation,"解释");
 const invalid=api.buildQbankExport([{...records[2],answer:[]},{...records[0],answer:["不匹配"]}]);
 assert.equal(invalid.questions.length,0);
 assert.equal(invalid.issues.length,2);
}

test("Qbank custom JSON export maps choice indexes, judgment values and text answers",()=>regression(api,assert));

test("Qbank 兼容导出：知识点可作分类且不添加来源字段",()=>{
 const {questions,issues}=api.buildQbankExport([{type:"single",question:"测试",options:["A.甲","B.乙"],answer:["A.甲"],sourceQuestionNo:17,knowledgePoints:["主题"]}]);
 assert.equal(issues.length,0);assert.equal(questions[0].category,"主题");assert.equal(questions[0].sourceQuestionNo,undefined);
});

test("一键投稿只包含题库和课程说明，不传递本地记录",()=>{
 const record={type:"judge",question:"测试",options:["A.对","B.错"],answer:["B.错"],course:"网络",semester:"2026秋",progress:{private:true},id:"local-id",source:"https://private.example"};
 const draft=api.buildQbankContribution([record],{course:"其他",semester:"2025"});
 assert.equal(draft.version,1);
 assert.equal(draft.name,"网络");
 assert.equal(draft.source,"学习通题库 · 网络 · 2026秋");
 assert.deepEqual(draft.questions[0].answer,false);
 assert.deepEqual(Object.keys(draft).sort(),["name","questions","source","version"]);
 assert.equal(JSON.stringify(draft).includes("private"),false);
 assert.throws(()=>api.buildQbankContribution([{...record,answer:[]}]),/补全/);
 assert.throws(()=>api.buildQbankContribution([]),/空/);
 assert.equal(api.buildQbankContribution([record,{...record,course:"算法"}]).name,"");
});


test("投稿权限以实际 manifest 为准，旧清单提示重新加载而不是重复申请",async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,"../manifest.json"),"utf8"));
 let calls=[];
 const extension={runtime:{getManifest:()=>manifest},permissions:{request:async p=>{calls.push(p);return true;}}};
 await api.requestQbankPermission(extension);
 assert.deepEqual(calls,[{origins:["https://qbank.junpgle.me/*"]}]);
 extension.runtime.getManifest=()=>({...manifest,optional_host_permissions:[]});
 await assert.rejects(api.requestQbankPermission(extension),/重新加载/);
 assert.equal(calls.length,1);
 extension.runtime.getManifest=()=>manifest;
 extension.permissions.request=async()=>{throw Error("Only permissions specified in the manifest may be requested.");};
 await assert.rejects(api.requestQbankPermission(extension),/重新加载/);
 extension.permissions.request=async()=>false;
 await assert.rejects(api.requestQbankPermission(extension),/未授权/);
 extension.permissions.request=async()=>{throw Error("This function must be called during a user gesture");};
 await assert.rejects(api.requestQbankPermission(extension),/重新点击/);
});
