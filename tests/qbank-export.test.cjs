const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../src/app.js"), "utf8");
const api = new Function("document", source.replace("\ninit();", "\n") +
  "\nreturn {buildQbankExport};")({querySelector:()=>null,querySelectorAll:()=>[]});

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
