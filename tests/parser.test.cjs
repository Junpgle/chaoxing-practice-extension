// Run with: node --test tests/parser.test.cjs
// Synthetic fixtures only; no personal exam data is included.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../src/app.js"), "utf8");
const documentStub = { querySelector: () => null, querySelectorAll: () => [] };
const api = new Function("document", source.replace("\ninit();", "\n") +
  "\nreturn {parseChaoxingText,normalizeQuestions,mergeQuestions};")(documentStub);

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
