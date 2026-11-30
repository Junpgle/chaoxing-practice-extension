// Run with: node --test tests/parser.test.cjs
// Synthetic fixtures only; no personal exam data is included.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../src/app.js"), "utf8");
const documentStub = { querySelector: () => null, querySelectorAll: () => [] };
const api = new Function("document", source.replace("\ninit();", "\n") +
  "\nreturn {parseChaoxingText,normalizeQuestions,mergeQuestions,mergeQuestionsDetailed,makeCaptureReport,buildQbankExport,pagePaperKey};")(documentStub);

function regression(api, assert) {
 const parse = raw => api.normalizeQuestions(api.parseChaoxingText(raw));
 const input = [
   "题量： 6",
   "一. 单选题（共 2 题）",
   "1. (单选题)", "测试分行选项？", "收藏", "A.", "甲", "B.", "乙", "我的答案:A", "正确答案:B", "知识点：", "难易度：", "AI讲解",
   "2. （单选题）测试分行选项？", "A. 丙", "B. 丁", "我的答案:A 正确答案:B", "难易度：",
   "二. 多选题（共 1 题）", "3. (多选题)选出两项", "A. 甲", "B. 乙", "C. 丙", "正确答案：AC",
   "三. 填空题（共 1 题）", "4. (填空题)填写名称。", "我的答案：", "正确答案：", "(1) 示例", "知识点：", "难易度：",
   "四. 判断题（共 1 题）", "5. (判断题)测试判断。", "A. 对", "B. 错", "正确答案:对",
   "五. 简答题（共 1 题）", "6. (简答题)请简述。", "我的答案：", "正确答案：", "甲、乙；丙，丁", "第二行", "知识点：", "难易度：", "AI讲解", "一. 单选题", "1", "2"
 ].join("\n");
 const questions = parse(input);
 assert.equal(questions.length,6);
 assert.deepEqual(questions.map(q=>q.sourceQuestionNo),[1,2,3,4,5,6]);
 assert.deepEqual(questions[0].options,["A.甲","B.乙"]);
 assert.deepEqual(questions.map(q=>q.answer),[["B.乙"],["B.丁"],["A.甲","C.丙"],["示例"],["A.对"],["甲、乙；丙，丁\n第二行"]]);
 assert.equal(questions[3].question,"填写名称。");
 assert.equal(questions[5].question,"请简述。");
 const fresh=api.mergeQuestions([],questions);
 assert.equal(fresh.length,6);
 assert.equal(api.mergeQuestions(fresh,questions).length,6);
 const legacy={...questions[3],id:"legacy-blank",question:"填写名称。\n我的答案：\n(1) 示例\n知识点：",answer:[]};
 const repaired=api.mergeQuestions([legacy],questions);
 assert.equal(repaired.length,6);
 assert.equal(repaired[0].id,"legacy-blank");
 assert.equal(repaired[0].question,"填写名称。");
 assert.deepEqual(repaired[0].answer,["示例"]);
 assert.equal(api.mergeQuestions([questions[0]],[{...questions[0],answer:["A.甲"]}]).length,2);
}

test("split options, multiline answers, metadata, deduplication and legacy repair", () => regression(api, assert));

test("整卷重复题、知识点、缺题报告、关闭去重及恢复",()=>{
 const input=["题量：4","一. 单选题（共 4 题）","1. (单选题)重复题","A.甲","B.乙","正确答案:A","知识点：主题一","难易度：","2. (单选题)重复题","A.甲","B.乙","正确答案:A","知识点：","主题二","难易度：","3. (单选题)另一题","A.甲","B.乙","正确答案:B","4. (排序题)未知题型"].join("\n");
 const info={};const parsed=api.normalizeQuestions(api.parseChaoxingText(input,info));
 assert.equal(parsed.length,3);assert.equal(info.expected,4);assert.deepEqual(info.failed,[{no:4,reason:"暂不支持的题型：排序题"}]);
 assert.deepEqual(parsed[1].knowledgePoints,["主题二"]);
 const on=api.mergeQuestionsDetailed([],parsed,true);
 assert.equal(on.questions.length,2);assert.equal(on.duplicates.length,1);
 assert.deepEqual(on.questions[0].knowledgePoints,["主题一","主题二"]);
 assert.deepEqual(on.questions[0].sourceOccurrences.map(o=>o.no),[1,2]);
 const report=api.makeCaptureReport(info,parsed,on,2,true);
 assert.equal(report.missing,1);assert.equal(report.duplicatePairs.length,1);assert.equal(report.answerIssues.length,0);
 assert.equal(report.duplicatePairs[0].no,2);assert.equal(report.duplicatePairs[0].sameAs,1);
 const off=api.mergeQuestionsDetailed([],parsed,false);assert.equal(off.questions.length,3);
 assert.equal(api.mergeQuestionsDetailed(off.questions,parsed,false).questions.length,3);
 const restored=api.mergeQuestionsDetailed(on.questions,parsed,false);
 assert.equal(restored.questions.length,3);assert.equal(restored.questions[0].id,on.questions[0].id);
 assert.equal(api.buildQbankExport(off.questions).questions.length,3);
 const other=api.normalizeQuestions(api.parseChaoxingText(input,{},"paper-1234567812345678"));
 assert.equal(api.mergeQuestionsDetailed(off.questions,other,false).questions.length,6);
});
test("区分缺答案、未读取题头和不同答案；试卷来源忽略会话参数",()=>{
 const input=["题量：3","一. 单选题（共 3 题）","1. (单选题)相同题","A.甲","B.乙","正确答案:A","2. (单选题)相同题","A.甲","B.乙","正确答案:B"].join("\n");
 const info={};const q=api.normalizeQuestions(api.parseChaoxingText(input,info));
 const on=api.mergeQuestionsDetailed([],q,true);const r=api.makeCaptureReport(info,q,on,2,true);
 assert.equal(on.questions.length,2);assert.equal(r.duplicatePairs.length,0);assert.equal(r.unseen,1);
 const singleInfo={};const single=api.normalizeQuestions(api.parseChaoxingText("题量：365\n1. (单选题)单题\nA.甲\nB.乙",singleInfo));
 const singleReport=api.makeCaptureReport(singleInfo,single,null,0,true);
 assert.equal(singleReport.expected,1);assert.equal(singleReport.missing,0);assert.equal(singleReport.answerIssues.length,1);
 assert.equal(api.pagePaperKey("https://example.com/x?id=1&token=secret","a"),api.pagePaperKey("https://example.com/x?token=other&id=1","b"));
 assert.notEqual(api.pagePaperKey("https://example.com/x?id=1","a"),api.pagePaperKey("https://example.com/x?id=2","a"));
});
