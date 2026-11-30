const STORE_KEY = "studyPracticeState";
const DEFAULT_META = {
  course: "马克思主义基本原理",
  semester: "2026春",
  source: "学习通题库"
};

const sampleQuestions = [
  {
    id: "sample_1",
    type: "single",
    question: "下列哪一项属于操作系统？",
    options: ["Microsoft Word", "Windows", "Photoshop", "PowerPoint"],
    answer: ["Windows"],
    analysis: "Windows 是操作系统，其他选项是应用软件。",
    tags: ["计算机基础"]
  },
  {
    id: "sample_2",
    type: "multiple",
    question: "以下属于输入设备的是？",
    options: ["键盘", "显示器", "鼠标", "打印机"],
    answer: ["键盘", "鼠标"],
    analysis: "键盘和鼠标用于输入信息；显示器和打印机主要用于输出。",
    tags: ["计算机基础"]
  },
  {
    id: "sample_3",
    type: "judge",
    question: "HTTP 是一种应用层协议。",
    options: ["正确", "错误"],
    answer: ["正确"],
    analysis: "HTTP 工作在应用层，常用于网页数据传输。",
    tags: ["网络"]
  },
  {
    id: "sample_4",
    type: "blank",
    question: "马克思主义哲学认为，事物发展的根本原因在于事物的____。",
    options: [],
    answer: ["内部矛盾"],
    analysis: "内因是事物变化发展的根据。",
    tags: ["哲学"]
  }
];

const state = {
  questions: [],
  recalls: [],
  metadata: { ...DEFAULT_META },
  progress: {},
  mode: "all",
  filter: null,
  currentId: null,
  checked: false,
  deduplicate: true,
  captureReport: null
};

const els = {
  bankSummary: document.querySelector("#bankSummary"),
  resetProgressBtn: document.querySelector("#resetProgressBtn"),
  emptyState: document.querySelector("#emptyState"),
  practiceView: document.querySelector("#practiceView"),
  courseInput: document.querySelector("#courseInput"),
  semesterInput: document.querySelector("#semesterInput"),
  importText: document.querySelector("#importText"),
  appendText: document.querySelector("#appendText"),
  recallText: document.querySelector("#recallText"),
  examTypeInput: document.querySelector("#examTypeInput"),
  confidenceInput: document.querySelector("#confidenceInput"),
  importBtn: document.querySelector("#importBtn"),
  appendBtn: document.querySelector("#appendBtn"),
  importRecallBtn: document.querySelector("#importRecallBtn"),
  extractPageBtn: document.querySelector("#extractPageBtn"),
  extractAppendBtn: document.querySelector("#extractAppendBtn"),
  exportDocBtn: document.querySelector("#exportDocBtn"),
  exportQbankBtn: document.querySelector("#exportQbankBtn"),
  contributeQbankBtn: document.querySelector("#contributeQbankBtn"),
  qbankContributionStatus: document.querySelector("#qbankContributionStatus"),
  exportTopBtn: document.querySelector("#exportTopBtn"),
  exportAnalysisBtn: document.querySelector("#exportAnalysisBtn"),
  practiceTopBtn: document.querySelector("#practiceTopBtn"),
  clearBankBtn: document.querySelector("#clearBankBtn"),
  loadSampleBtn: document.querySelector("#loadSampleBtn"),
  saveCurrentBtn: document.querySelector("#saveCurrentBtn"),
  saveAndNextBtn: document.querySelector("#saveAndNextBtn"),
  autoCountInput: document.querySelector("#autoCountInput"),
  autoCollectBtn: document.querySelector("#autoCollectBtn"),
  stopAutoCollectBtn: document.querySelector("#stopAutoCollectBtn"),
  captureStatus: document.querySelector("#captureStatus"),
  deduplicateInput: document.querySelector("#deduplicateInput"),
  captureReportPanel: document.querySelector("#captureReportPanel"),
  captureReportSummary: document.querySelector("#captureReportSummary"),
  captureReportDetails: document.querySelector("#captureReportDetails"),
  exportNativeBtn: document.querySelector("#exportNativeBtn"),
  modeButtons: [...document.querySelectorAll(".mode-button")],
  questionCounter: document.querySelector("#questionCounter"),
  questionType: document.querySelector("#questionType"),
  jumpInput: document.querySelector("#jumpInput"),
  jumpBtn: document.querySelector("#jumpBtn"),
  filterNotice: document.querySelector("#filterNotice"),
  filterText: document.querySelector("#filterText"),
  clearFilterBtn: document.querySelector("#clearFilterBtn"),
  questionText: document.querySelector("#questionText"),
  questionTags: document.querySelector("#questionTags"),
  optionsList: document.querySelector("#optionsList"),
  textAnswer: document.querySelector("#textAnswer"),
  resultPanel: document.querySelector("#resultPanel"),
  resultTitle: document.querySelector("#resultTitle"),
  answerText: document.querySelector("#answerText"),
  analysisText: document.querySelector("#analysisText"),
  analysisStats: document.querySelector("#analysisStats"),
  typeAnalysis: document.querySelector("#typeAnalysis"),
  tagAnalysis: document.querySelector("#tagAnalysis"),
  keywordAnalysis: document.querySelector("#keywordAnalysis"),
  topQuestionAnalysis: document.querySelector("#topQuestionAnalysis"),
  favoriteBtn: document.querySelector("#favoriteBtn"),
  checkBtn: document.querySelector("#checkBtn"),
  nextBtn: document.querySelector("#nextBtn")
};

init();

async function init() {
  const saved = await loadState();
  state.questions = saved.questions || [];
  state.recalls = saved.recalls || [];
  state.metadata = { ...DEFAULT_META, ...(saved.metadata || {}) };
  state.progress = saved.progress || {};
  state.mode = saved.mode || "all";
  state.filter = saved.filter || null;
  state.currentId = saved.currentId || null;
  state.deduplicate = saved.deduplicate !== false;
  state.captureReport = saved.captureReport || null;
  els.deduplicateInput.checked = state.deduplicate;
  renderCaptureReport();
  els.courseInput.value = state.metadata.course;
  els.semesterInput.value = state.metadata.semester;

  bindEvents();
  render();
}

function bindEvents() {
  els.importBtn.addEventListener("click", () => importQuestions(els.importText.value, false));
  els.appendBtn.addEventListener("click", () => importQuestions(els.appendText.value, true));
  els.importRecallBtn.addEventListener("click", importRecalls);
  els.extractPageBtn.addEventListener("click", () => extractCurrentPageText(els.importText));
  els.extractAppendBtn.addEventListener("click", () => extractCurrentPageText(els.appendText));
  els.exportDocBtn.addEventListener("click", exportQuestionBankDocument);
  els.exportQbankBtn.addEventListener("click", exportQbankJson);
  els.contributeQbankBtn.addEventListener("click", contributeToQbank);
  els.exportNativeBtn.addEventListener("click", exportNativeJson);
  els.deduplicateInput.addEventListener("change", async () => {
    state.deduplicate = els.deduplicateInput.checked;
    await saveState();
    setCaptureStatus(state.deduplicate ? "已启用自动去重；不删除现有题目。" : "已关闭自动去重；重新采集原卷可补回重复题。");
  });
  els.exportTopBtn.addEventListener("click", exportTopQuestionsDocument);
  els.exportAnalysisBtn.addEventListener("click", exportAnalysisDocument);
  els.practiceTopBtn.addEventListener("click", practiceTopQuestions);
  els.courseInput.addEventListener("change", syncMetadata);
  els.semesterInput.addEventListener("change", syncMetadata);
  els.saveCurrentBtn.addEventListener("click", saveCurrentQuestionFromPage);
  els.saveAndNextBtn.addEventListener("click", saveCurrentQuestionAndGoNext);
  els.autoCollectBtn.addEventListener("click", startAutoCollect);
  els.stopAutoCollectBtn.addEventListener("click", stopAutoCollect);
  els.loadSampleBtn.addEventListener("click", () => {
    state.captureReport = null;
    renderCaptureReport();
    state.questions = normalizeQuestions(sampleQuestions);
    state.currentId = state.questions[0]?.id || null;
    state.checked = false;
    persistAndRender();
  });
  els.clearBankBtn.addEventListener("click", () => {
    if (!confirm("确定清空题库？学习记录和回忆题也会一起清空。")) return;
    state.questions = [];
    state.captureReport = null;
    renderCaptureReport();
    state.recalls = [];
    state.progress = {};
    state.currentId = null;
    state.checked = false;
    persistAndRender();
  });
  els.resetProgressBtn.addEventListener("click", () => {
    if (!confirm("确定重置做题记录？题库会保留。")) return;
    state.progress = {};
    state.checked = false;
    persistAndRender();
  });
  els.modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.mode = button.dataset.mode;
      state.currentId = getQuestionPool()[0]?.id || null;
      state.checked = false;
      persistAndRender();
    });
  });
  els.favoriteBtn.addEventListener("click", toggleFavorite);
  els.jumpBtn.addEventListener("click", jumpToInputIndex);
  els.jumpInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") jumpToInputIndex();
  });
  els.clearFilterBtn.addEventListener("click", clearActiveFilter);
  els.checkBtn.addEventListener("click", checkAnswer);
  els.nextBtn.addEventListener("click", () => {
    state.currentId = pickNextQuestion(state.currentId)?.id || null;
    state.checked = false;
    persistAndRender();
  });
  els.optionsList.addEventListener("change", () => {
    [...els.optionsList.querySelectorAll(".option-row")].forEach((row) => {
      row.classList.toggle("is-selected", row.querySelector("input").checked);
    });
  });
}

function syncMetadata() {
  state.metadata = currentMetadata();
  saveState();
}

function currentMetadata() {
  return {
    course: els.courseInput.value.trim() || DEFAULT_META.course,
    semester: els.semesterInput.value.trim() || DEFAULT_META.semester,
    source: DEFAULT_META.source
  };
}

const autoCollect = {
  running: false,
  stopped: false
};

async function extractCurrentPageText(target) {
  try {
    const {text,paperKey} = await readCurrentPage();
    const info = {};
    const parsed = normalizeQuestions(parseChaoxingText(text,info,paperKey));
    target.value = parsed.length || info.headers || info.expected ? JSON.stringify({questions:parsed,captureInfo:info},null,2) : text.trim();
    if(info.headers || info.expected) {
      state.captureReport = makeCaptureReport(info,parsed,null,state.questions.length,state.deduplicate);
      renderCaptureReport(); await saveState();
    }
    if (!target.value) alert("当前页面没有读取到可见文本。");
  } catch {
    alert("读取当前页失败。可以直接复制题库文本后粘贴导入。");
  }
}

async function saveCurrentQuestionFromPage() {
  try {
    const added = await collectCurrentQuestionWithRetry();
    setCaptureStatus(lastCaptureReport || `新增 ${added} 道题。`);
  } catch (error) {
    alert(`保存当前题失败：${error.message || "没有识别到当前题"}`);
  }
}

async function saveCurrentQuestionAndGoNext() {
  try {
    await collectCurrentQuestionWithRetry();
    const moved = await clickNextQuestion();
    setCaptureStatus(moved ? "已保存，并跳到下一题。" : "已保存，但没有找到“下一题”按钮。");
  } catch (error) {
    alert(`保存并跳转失败：${error.message || "没有识别到当前题"}`);
  }
}

function setCaptureStatus(message) {
  els.captureStatus.textContent = message;
}

async function startAutoCollect() {
  if (autoCollect.running) return;

  const limit = clampNumber(Number(els.autoCountInput.value), 1, 500, 50);
  autoCollect.running = true;
  autoCollect.stopped = false;
  setAutoCollectUi(true);

  let addedTotal = 0;
  let visited = 0;

  try {
    for (let i = 0; i < limit; i += 1) {
      if (autoCollect.stopped) break;

      const added = await collectCurrentQuestionWithRetry();
      addedTotal += added;
      visited += 1;
      setCaptureStatus(`连续采集中：已处理 ${visited}/${limit} 题，新增 ${addedTotal} 题。`);

      if (autoCollect.stopped || i + 1 >= limit) break;
      if (state.captureReport?.recognized > 1) {
        setCaptureStatus(`整卷已采集：识别 ${state.captureReport.recognized} 题，新增 ${addedTotal} 题。`);
        return;
      }
      const currentQuestion = await getCurrentPageQuestionText();
      const moved = await clickNextQuestion();
      if (!moved) {
        setCaptureStatus(`已停止：没有找到下一题。已处理 ${visited} 题，新增 ${addedTotal} 题。`);
        return;
      }

      if (!(await waitForQuestionReady(currentQuestion))) throw Error("下一题尚未加载或题号未变化");
      await sleep(650);
    }

    const reason = autoCollect.stopped ? "已停止" : "已完成";
    setCaptureStatus(`${reason}：已处理 ${visited} 题，新增 ${addedTotal} 题。`);
  } catch (error) {
    setCaptureStatus(`连续采集已暂停：${error.message || "没有识别到当前题"}。已处理 ${visited} 题，新增 ${addedTotal} 题。`);
  } finally {
    autoCollect.running = false;
    autoCollect.stopped = false;
    setAutoCollectUi(false);
  }
}

function stopAutoCollect() {
  autoCollect.stopped = true;
  setCaptureStatus("正在停止，等当前题处理完。");
}

function setAutoCollectUi(running) {
  els.autoCollectBtn.disabled = running;
  els.saveCurrentBtn.disabled = running;
  els.saveAndNextBtn.disabled = running;
  els.autoCountInput.disabled = running;
  els.deduplicateInput.disabled = running;
  els.stopAutoCollectBtn.classList.toggle("is-hidden", !running);
}

function clampNumber(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

async function getCurrentPageQuestionText() {
  const text = await readCurrentPageText();
  const q = parseChaoxingText(text)[0];
  return q ? JSON.stringify([q.sourceQuestionNo, fingerprint(q)]) : "";
}

async function waitForQuestionReady(startQuestion) {
  const deadline = Date.now() + 6000;

  while (Date.now() < deadline) {
    await sleep(300);
    const question = await getCurrentPageQuestionText();
    if (question && question !== startQuestion) return true;
  }

  const currentQuestion = await getCurrentPageQuestionText();
  return Boolean(currentQuestion && currentQuestion !== startQuestion);
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

// Qbank custom upload accepts zero-based numeric answers for choices,
// boolean answers for judgments, and full text answers for fill/essay items.
function buildQbankExport(questions) {
  const types = { single: "single", multiple: "multiple", judge: "judgment", blank: "fill", text: "big" };
  const genericTags = new Set(["学习通导入", "整卷预览", "单选题", "多选题", "判断题", "填空题", "主观题", "简答题", "题目"]);
  const clean = value => String(value ?? "").trim();
  const stripLabel = value => clean(value).replace(/^[A-Ha-h][.、．)）]\s*/, "");
  const truth = value => {
    const v = stripLabel(value).toLowerCase();
    if (/^(对|正确|√|true|t|是|yes)$/.test(v)) return true;
    if (/^(错|错误|×|✕|false|f|否|no)$/.test(v)) return false;
    return null;
  };
  const issues = [];
  const courses = new Set(questions.map(q => clean(q.course)).filter(Boolean));
  const exported = questions.map((q, index) => {
    const no = q.sourceQuestionNo ?? index + 1;
    const type = types[q.type];
    const question = clean(q.question);
    const options = Array.isArray(q.options) ? q.options.map(clean) : [];
    const answers = Array.isArray(q.answer) ? q.answer.map(clean).filter(Boolean) : [];
    const issue = message => issues.push({ no, message });
    const findIndex = value => {
      const exact = options.indexOf(value);
      if (exact >= 0) return exact;
      if (/^[A-Ha-h]$/.test(value)) {
        const n = value.toUpperCase().charCodeAt(0) - 65;
        if (n < options.length) return n;
      }
      const matches = options.map((opt, i) => stripLabel(opt) === value ? i : -1).filter(i => i >= 0);
      return matches.length === 1 ? matches[0] : -1;
    };
    if (!type || !question) {
      issue("不支持的题型或空题干");
      return null;
    }
    let answer;
    let targetOptions = [];
    if (type === "judgment") {
      const idx = answers.length === 1 ? findIndex(answers[0]) : -1;
      answer = answers.length === 1 ? truth(idx >= 0 ? options[idx] : answers[0]) : null;
      // Qbank defaults an unknown judgment to true, so never export unknown truth values.
      if (answer === null) {
        issue("判断题缺少可识别的对错答案");
        return null;
      }
    } else if (type === "fill" || type === "big") {
      if (!answers.length) {
        issue("缺少参考答案");
        return null;
      }
      // Qbank's fill parser understands numbered blanks. Preserve long answers as text.
      answer = type === "fill" && answers.length > 1
        ? answers.map((value, i) => "填空" + (i + 1) + "：" + value).join("；")
        : answers.join("\n");
      if (type === "fill") {
        answer = answer.replace(/(^|\n)\s*[（(](\d+)[）)]\s*/g, (_, prefix, n) => prefix + "填空" + n + "：");
      }
    } else {
      // Keep order; remove display letters so Qbank does not render A. A. ...
      targetOptions = options.map(stripLabel);
      if (!targetOptions.length || targetOptions.some(opt => !opt)) {
        issue("选项缺失");
        return null;
      }
      answer = [...new Set(answers.map(findIndex))].sort((a, b) => a - b);
      if (!answer.length || answer.includes(-1) || (type === "single" && answer.length !== 1)) {
        issue("正确答案缺失或无法匹配选项");
        return null;
      }
    }
    const tags = (q.tags || []).map(clean).filter(tag => tag && !genericTags.has(tag) && tag !== q.course);
    const chapter = tags[0] || clean((q.knowledgePoints || [])[0]) || "全部题目";
    const category = courses.size > 1 && q.course ? q.course + " / " + chapter : chapter;
    return { type, question, options: targetOptions, answer, explanation: clean(q.analysis), category };
  }).filter(Boolean);
  return { questions: exported, issues };
}

// 只传递兼容题库和课程说明，不传递本地练习记录或原试卷链接。
function buildQbankContribution(records,metadata={}){
 if(!Array.isArray(records)||!records.length)throw Error("题库还是空的，请先采集或导入题目。");
 if(records.length>1500)throw Error("单次投稿最多 1500 题，请拆分题库。");
 const {questions,issues}=buildQbankExport(records);
 if(issues.length)throw Error("有 "+issues.length+" 道题需补全答案：\n"+issues.slice(0,12).map(x=>"第 "+x.no+" 题："+x.message).join("\n"));
 const unique=key=>[...new Set(records.map(q=>String(q[key]??"").trim()).filter(Boolean))];
 const courses=unique("course"),terms=unique("semester");
 const name=courses.length===1?courses[0]:courses.length>1?"":String(metadata.course??"").trim();
 const semester=terms.length?terms.join("、"):String(metadata.semester??"").trim();
 const draft={version:1,name:name.slice(0,100),source:("学习通题库 · "+[name,semester].filter(Boolean).join(" · ")).slice(0,500),questions};
 if(new TextEncoder().encode(JSON.stringify(draft)).length>750000)throw Error("投稿草稿超过 750 KB，请拆分题库。");
 return draft;
}

// 始终以浏览器实际加载的清单为准；更新本地文件不等于重新加载扩展。
const QBANK_PERMISSION_ORIGIN = "https://qbank.junpgle.me/*";
const QBANK_RELOAD_MESSAGE = "扩展权限清单尚未更新。请打开浏览器扩展程序管理页，找到 Study Practice Helper，点击重新加载（不要卸载），确认版本为 0.1.4 或更新版本，再重试投稿。";
function assertQbankPermissionDeclared(manifest){
 const declared=[...(manifest?.optional_host_permissions||[]),...(manifest?.host_permissions||[])];
 if(!declared.includes(QBANK_PERMISSION_ORIGIN))throw Error(QBANK_RELOAD_MESSAGE);
}
async function requestQbankPermission(extension=chrome){
 assertQbankPermissionDeclared(extension.runtime.getManifest());
 // 必须从用户点击事件直接调用；请求之前不进行异步权限查询。
 try{
  const granted=await extension.permissions.request({origins:[QBANK_PERMISSION_ORIGIN]});
  if(!granted)throw Error("未授权 Qbank 站点访问，请在浏览器权限提示中允许。");
 }catch(error){
  if(/only permissions specified in the manifest|not (?:specified|declared) in the manifest/i.test(error?.message||""))throw Error(QBANK_RELOAD_MESSAGE);
  if(/user gesture/i.test(error?.message||""))throw Error("浏览器需要用户主动授权，请重新点击「贡献至 Qbank」并确认权限。");
  throw error;
 }
}

async function contributeToQbank(){
 const button=els.contributeQbankBtn,status=els.qbankContributionStatus;
 if(button.disabled)return;
 let draft;
 try{assertQbankPermissionDeclared(chrome.runtime.getManifest());draft=buildQbankContribution(state.questions,state.metadata);}catch(error){status.textContent=error.message;return;}
 if(!confirm("将 "+draft.questions.length+" 道题传到 Qbank 投稿页作为本地临时草稿？\n不会自动提交或公开，需在网站登录、核对题目并确认分享授权。请勿传递无权公开或含个人信息的题库。"))return;
 button.disabled=true;status.textContent="正在打开 Qbank 投稿页…";
 try{
  await requestQbankPermission();
  const result=await chrome.runtime.sendMessage({type:"qbank-contribution",draft});
  if(!result?.success)throw Error(result?.error||"未确认草稿交接");
  status.textContent="草稿已交接，请在 Qbank 完成审核提交。";
 }catch(error){status.textContent="未能交接："+error.message+"。可使用导出 Qbank JSON 作为备用。";}
 finally{button.disabled=false;}
}

function exportNativeJson() {
  if (!state.questions.length) { alert("题库还是空的。"); return; }
  const blob = new Blob([JSON.stringify(state.questions,null,2)],{type:"application/json;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "完整题库_"+formatDateForFile(new Date())+".json";
  document.body.append(link);
  link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  setCaptureStatus("已导出完整题库（含原始题号及知识点）："+state.questions.length+" 道题。");
}

function exportQbankJson() {
  if (!state.questions.length) {
    alert("题库还是空的，先保存或导入一些题目。");
    return;
  }
  const { questions, issues } = buildQbankExport(state.questions);
  if (issues.length) {
    // Do not silently drop questions or cause Qbank to guess answers.
    alert("暂无法完整导出 Qbank 题库：" + issues.length + " 道题需要补全。\n" +
      issues.slice(0, 12).map(item => "第 " + item.no + " 题：" + item.message).join("\n") +
      (issues.length > 12 ? "\n……" : "") + "\n请先补全题目或答案，再重新导出。");
    return;
  }
  const blob = new Blob([JSON.stringify(questions, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "Qbank_题库_" + formatDateForFile(new Date()) + ".json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setCaptureStatus("已导出 Qbank 兼容 JSON：" + questions.length + " 道题。");
}

function exportQuestionBankDocument() {
  if (!state.questions.length) {
    alert("题库还是空的，先保存或导入一些题目。");
    return;
  }

  const html = buildQuestionBankDocument(state.questions);
  const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `题库_${formatDateForFile(new Date())}.doc`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportAnalysisDocument() {
  if (!state.questions.length) {
    alert("题库还是空的，先保存或导入一些题目。");
    return;
  }

  const data = analyzeQuestionBank();
  const html = buildAnalysisDocument(data);
  const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `题库分析_${formatDateForFile(new Date())}.doc`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportTopQuestionsDocument() {
  if (!state.questions.length) {
    alert("题库还是空的，先保存或导入一些题目。");
    return;
  }

  const entries = buildFrequencyEntries().slice(0, 100);
  const html = buildTopQuestionsDocument(entries);
  const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `高频题Top100_${formatDateForFile(new Date())}.doc`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function practiceTopQuestions() {
  const topIds = buildFrequencyEntries().slice(0, 100).map((entry) => entry.question.id);
  if (!topIds.length) {
    alert("题库还是空的，先保存或导入一些题目。");
    return;
  }

  state.mode = "all";
  state.filter = {
    kind: "高频题",
    label: "Top100",
    type: "top",
    ids: topIds
  };
  state.currentId = topIds[0] || null;
  state.checked = false;
  persistAndRender();
}

function buildQuestionBankDocument(questions) {
  const analysis = analyzeQuestionBank();
  const metadata = state.metadata || DEFAULT_META;
  const summary = questions.reduce((result, question) => {
    const label = typeLabel(question.type);
    result[label] = (result[label] || 0) + 1;
    return result;
  }, {});
  const summaryText = Object.entries(summary)
    .map(([label, count]) => `${escapeHtml(label)}：${count} 题`)
    .join("；");

  const questionItems = questions.map((question, index) => {
    const tags = [...new Set([typeLabel(question.type), ...(question.tags || [])])]
      .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
      .join("");
    const options = question.options.length
      ? `<ol class="options">${question.options.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ol>`
      : `<p class="blank-line">作答区：____________________________</p>`;
    const answer = question.answer.length ? question.answer.join("、") : "________________";
    const analysis = question.analysis || "________________";

    return `
      <section class="question">
        <h2>${index + 1}. ${escapeHtml(question.question)}</h2>
        <div class="tags">${tags}</div>
        ${sourceNumberLabel(question) ? `<p><strong>原始题号：</strong>${escapeHtml(sourceNumberLabel(question))}</p>` : ""}
        <p><strong>课程：</strong>${escapeHtml(question.course || metadata.course)}；<strong>学期：</strong>${escapeHtml(question.semester || metadata.semester)}；<strong>来源：</strong>${escapeHtml(question.source || metadata.source)}</p>
        ${options}
        <p><strong>答案：</strong>${escapeHtml(answer)}</p>
        <p><strong>解析：</strong>${escapeHtml(analysis)}</p>
      </section>
    `;
  }).join("");

  return `
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <title>题库导出</title>
    <style>
      body { font-family: "Microsoft YaHei", "SimSun", sans-serif; color: #1f2622; line-height: 1.6; }
      h1 { font-size: 24px; margin: 0 0 8px; }
      h2 { font-size: 16px; margin: 0 0 8px; }
      .meta { color: #59645d; margin: 0 0 18px; }
      .question { border-top: 1px solid #d9ded8; padding: 14px 0; page-break-inside: avoid; }
      .tags { margin: 6px 0 10px; }
      .tag { display: inline-block; border: 1px solid #9bc8bd; color: #174b40; padding: 2px 8px; margin: 0 6px 6px 0; border-radius: 12px; font-size: 12px; }
      .options { margin: 8px 0 10px 22px; padding: 0; }
      .options li { margin: 3px 0; }
      .blank-line { margin: 10px 0; }
      table { width: 100%; border-collapse: collapse; margin: 8px 0 16px; }
      th, td { border: 1px solid #d9ded8; padding: 7px 9px; text-align: left; }
      th { background: #e4f2ee; }
      .analysis-summary { margin: 18px 0 24px; page-break-inside: avoid; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(metadata.course)} ${escapeHtml(metadata.semester)} 题库导出</h1>
    <p class="meta">共 ${questions.length} 题；${summaryText || "暂无分类"}；导出时间：${escapeHtml(new Date().toLocaleString("zh-CN"))}</p>
    ${buildAnalysisSummarySection(analysis)}
    ${questionItems}
  </body>
</html>`;
}

function buildAnalysisSummarySection(data) {
  const rows = (entries, emptyLabel = "暂无数据") => {
    if (!entries.length) {
      return `<tr><td colspan="3">${escapeHtml(emptyLabel)}</td></tr>`;
    }

    return entries.slice(0, 10).map((entry) => `
      <tr>
        <td>${escapeHtml(entry.label)}</td>
        <td>${entry.count}</td>
        <td>${entry.percent}%</td>
      </tr>
    `).join("");
  };
  const inlineList = (entries) => {
    if (!entries.length) return "暂无数据";
    return entries.slice(0, 12).map((entry) => `${entry.label}（${entry.count}）`).join("、");
  };

  return `
    <section class="analysis-summary">
      <h2>题库分析摘要</h2>
      <p>答案覆盖：${data.answered} / ${data.total} 题，${data.answerRate}%</p>
      <p>回忆题：${data.recallCount} 条；已练习：${data.attempted} 题；错题：${data.wrong} 题；收藏：${data.favorite} 题</p>
      <p><strong>主要知识点：</strong>${escapeHtml(inlineList(data.tagEntries))}</p>
      <p><strong>高频关键词：</strong>${escapeHtml(inlineList(data.keywordEntries))}</p>
      <h2>题型分布</h2>
      <table>
        <thead><tr><th>题型</th><th>数量</th><th>占比</th></tr></thead>
        <tbody>${rows(data.typeEntries)}</tbody>
      </table>
      <h2>知识点 / 标签 Top 10</h2>
      <table>
        <thead><tr><th>名称</th><th>数量</th><th>占比</th></tr></thead>
        <tbody>${rows(data.tagEntries)}</tbody>
      </table>
      <h2>高频关键词 Top 10</h2>
      <table>
        <thead><tr><th>关键词</th><th>出现次数</th><th>参考占比</th></tr></thead>
        <tbody>${rows(data.keywordEntries)}</tbody>
      </table>
    </section>
  `;
}

function buildTopQuestionsDocument(entries) {
  const metadata = state.metadata || DEFAULT_META;
  const items = entries.map((entry, index) => {
    const question = entry.question;
    const options = question.options.length
      ? `<ol>${question.options.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ol>`
      : `<p>作答区：____________________________</p>`;
    return `
      <section class="question">
        <h2>${index + 1}. ${escapeHtml(question.question)}</h2>
        <p><strong>等级：</strong>${escapeHtml(entry.level)}；<strong>考频分：</strong>${entry.score}；<strong>完全重复：</strong>${entry.exactCount}；<strong>相似：</strong>${entry.similarCount}；<strong>同知识点：</strong>${entry.topicCount}</p>
        <p><strong>知识点：</strong>${escapeHtml([...entry.tags, ...entry.terms].join("、") || "暂无")}</p>
        ${options}
        <p><strong>答案：</strong>${escapeHtml(question.answer.length ? question.answer.join("、") : "________________")}</p>
        <p><strong>解析：</strong>${escapeHtml(question.analysis || "________________")}</p>
      </section>
    `;
  }).join("");

  return `
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <title>高频题 Top100</title>
    <style>
      body { font-family: "Microsoft YaHei", "SimSun", sans-serif; color: #1f2622; line-height: 1.6; }
      h1 { font-size: 24px; margin: 0 0 8px; }
      h2 { font-size: 16px; margin: 0 0 8px; }
      .meta { color: #59645d; margin: 0 0 18px; }
      .question { border-top: 1px solid #d9ded8; padding: 14px 0; page-break-inside: avoid; }
      ol { margin: 8px 0 10px 22px; padding: 0; }
      li { margin: 3px 0; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(metadata.course)} ${escapeHtml(metadata.semester)} 高频题 Top100</h1>
    <p class="meta">基于题库 ${state.questions.length} 题、回忆题 ${state.recalls.length} 条生成；导出时间：${escapeHtml(new Date().toLocaleString("zh-CN"))}</p>
    ${items}
  </body>
</html>`;
}

function formatDateForFile(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}`;
}

function todayString() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function buildAnalysisDocument(data) {
  const section = (title, entries) => `
    <h2>${escapeHtml(title)}</h2>
    <table>
      <thead><tr><th>名称</th><th>数量</th><th>占比</th></tr></thead>
      <tbody>
        ${entries.map((entry) => `
          <tr>
            <td>${escapeHtml(entry.label)}</td>
            <td>${entry.count}</td>
            <td>${entry.percent}%</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;

  return `
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <title>题库分析</title>
    <style>
      body { font-family: "Microsoft YaHei", "SimSun", sans-serif; color: #1f2622; line-height: 1.6; }
      h1 { font-size: 24px; margin: 0 0 8px; }
      h2 { font-size: 18px; margin: 22px 0 8px; }
      p { margin: 4px 0; }
      table { width: 100%; border-collapse: collapse; margin: 8px 0 16px; }
      th, td { border: 1px solid #d9ded8; padding: 7px 9px; text-align: left; }
      th { background: #e4f2ee; }
    </style>
  </head>
  <body>
    <h1>题库分析</h1>
    <p>总题量：${data.total} 题</p>
    <p>回忆题：${data.recallCount} 条</p>
    <p>答案覆盖：${data.answered} 题，${data.answerRate}%</p>
    <p>已练习：${data.attempted} 题；错题：${data.wrong} 题；收藏：${data.favorite} 题</p>
    <p>导出时间：${escapeHtml(new Date().toLocaleString("zh-CN"))}</p>
    ${section("题型分布", data.typeEntries)}
    ${section("知识点 / 标签", data.tagEntries)}
    ${section("高频关键词", data.keywordEntries)}
    ${section("高频题 Top 20", data.frequencyEntries.slice(0, 20).map((entry) => ({
      label: entry.question.question,
      count: entry.score,
      percent: entry.exactCount
    })))}
  </body>
</html>`;
}

let lastCaptureReport = "";

function makeCaptureReport(info,parsed,merged,bankCount,deduplicate) {
  const groups = new Map(), duplicatePairs = [];
  for (const q of parsed) {
    if (!q.answer.length) continue;
    const key = JSON.stringify([q.course,q.semester,fingerprint(q),[...q.answer].sort()]);
    if(groups.has(key)) duplicatePairs.push({no:q.sourceQuestionNo??null,sameAs:groups.get(key).sourceQuestionNo??null,question:q.question});
    else groups.set(key,q);
  }
  const expected = Math.max(info?.expected||0,info?.headers||0,parsed.length);
  const failed = Array.isArray(info?.failed)?info.failed:[];
  return {expected,recognized:parsed.length,missing:Math.max(0,expected-parsed.length),failed,
    unseen:Math.max(0,expected-Math.max(info?.headers||0,parsed.length)),
    duplicatePairs,answerIssues:buildQbankExport(parsed).issues,
    added:merged?merged.added:null,existing:merged?merged.existing:null,
    mergedDuplicates:merged?merged.duplicates:[],bankCount,deduplicate,preview:!merged};
}

function captureReportSummary(r) {
  return `原卷/本次 ${r.expected} 题 · 成功识别 ${r.recognized} 题 · 重复 ${r.duplicatePairs.length} 题 · 识别失败 ${r.missing} 题`+
    (r.preview?"（预览，尚未保存）":`；新增 ${r.added} 题，已存在 ${r.existing} 题，重复合并 ${r.mergedDuplicates.length} 题。当前题库 ${r.bankCount} 题。`);
}

function renderCaptureReport() {
  const r=state.captureReport;
  els.captureReportPanel.classList.toggle("is-hidden",!r);
  if(!r)return;
  els.captureReportSummary.textContent=captureReportSummary(r);
  const lines=[r.deduplicate?"自动去重：开启":"自动去重：关闭（保留不同原始题号的重复题）"];
  for(const d of r.duplicatePairs)lines.push(`重复：第 ${d.no??"?"} 题与第 ${d.sameAs??"?"} 题相同 — ${d.question}`);
  for(const d of r.mergedDuplicates)lines.push(`已合并：第 ${d.no??"?"} 题 → ${d.sameAs==null?"已有题目":"第 "+d.sameAs+" 题"}`);
  for(const f of r.failed)lines.push(`未识别：第 ${f.no} 题（${f.reason}）`);
  if(r.unseen)lines.push(`另有 ${r.unseen} 题未读取到题头，请检查原网页是否完整加载。`);
  for(const a of r.answerIssues)lines.push(`答案/格式待补：第 ${a.no} 题（${a.message}）`);
  if(r.missing)lines.unshift("警告：有题目未成功识别，请检查原卷。");
  els.captureReportPanel.classList.toggle("has-gap",r.missing>0);
  els.captureReportDetails.textContent=lines.join("\n");
}

function sourceNumberLabel(q) {
  return [...new Set([q.sourceQuestionNo,...(q.sourceOccurrences||[]).map(o=>o.no)].filter(Number.isInteger))].join("、");
}

async function collectCurrentQuestion() {
  const {text,paperKey}=await readCurrentPage();
  const info={};
  const parsed=normalizeQuestions(parseChaoxingText(text,info,paperKey));
  const merged=mergeQuestionsDetailed(state.questions,parsed,state.deduplicate);
  state.questions=merged.questions;
  state.captureReport=makeCaptureReport(info,parsed,merged,state.questions.length,state.deduplicate);
  lastCaptureReport=captureReportSummary(state.captureReport);
  renderCaptureReport();
  if(!state.currentId&&state.questions[0])state.currentId=state.questions[0].id;
  state.checked=false;
  await persistAndRender();
  if(!parsed.length)throw Error("没有识别到当前题");
  return merged.added;
}

async function collectCurrentQuestionWithRetry() {
  const deadline = Date.now() + 8000;
  let lastError = null;

  while (Date.now() < deadline) {
    try {
      return await collectCurrentQuestion();
    } catch (error) {
      lastError = error;
      await sleep(350);
    }
  }

  throw lastError || new Error("等待题目加载超时");
}

// Stable local source identifiers; never store the original URL or session parameters.
function stablePaperKey(value) {
  let a=2166136261,b=2246822519;
  for(const ch of String(value)){const n=ch.codePointAt(0);a=Math.imul(a^n,16777619);b=Math.imul(b^n,3266489917);}
  return "paper-"+(a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0");
}
function pagePaperKey(url,text) {
  // Only stable paper/course identifiers are included; ignore access/session parameters.
  const match=String(url||"").match(/^(https?:\/\/[^?#]+)\?([^#]*)/i);
  if(match){
    const allowed=["courseid","classid","clazzid","examanswerid","examid","id","relationid"];
    const values=new Map();
    for(const field of match[2].split("&")){
      const [key,value]=field.split("=");
      if(allowed.includes(key.toLowerCase()) && /^\d+$/.test(value||""))values.set(key.toLowerCase(),value);
    }
    if(["examanswerid","examid","id","relationid"].some(k=>values.has(k)))return stablePaperKey(JSON.stringify([match[1],[...values].sort()]));
  }
  return stablePaperKey(String(text).trim().replace(/\s+/g," "));
}
async function readCurrentPage() {
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.id)throw Error("no active tab");
  const [result]=await chrome.scripting.executeScript({
    target:{tabId:tab.id},
    func:()=>document.body?.innerText||""
  });
  const text=result?.result||"";
  return {text,paperKey:pagePaperKey(tab.url,text)};
}
async function readCurrentPageText() {
  return (await readCurrentPage()).text;
}

async function clickNextQuestion() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error("no active tab");
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const visible = (element) => {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== "none"
          && style.visibility !== "hidden"
          && rect.width > 0
          && rect.height > 0;
      };
      const candidates = [...document.querySelectorAll("button, a, input[type='button'], input[type='submit'], [role='button']")];
      const next = candidates.find((element) => {
        const text = (element.innerText || element.value || element.getAttribute("aria-label") || "").trim();
        return visible(element)
          && !element.disabled
          && element.getAttribute("aria-disabled") !== "true"
          && /^下一题$|下一题/.test(text);
      });
      if (!next) return false;
      next.click();
      return true;
    }
  });
  return Boolean(result?.result);
}

async function importQuestions(input,append) {
  state.metadata=currentMetadata();
  const info={};
  let raw;
  try {
    const value=JSON.parse(input);
    raw=Array.isArray(value)?value:Array.isArray(value?.questions)?value.questions:value?.question?[value]:[];
    if(value?.captureInfo&&Number.isInteger(value.captureInfo.headers)&&Number.isInteger(value.captureInfo.expected)){
      Object.assign(info,value.captureInfo);
    }
  } catch {
    const page=parseChaoxingText(input,info);
    raw=page.length||info.headers?page:parsePlainText(input);
  }
  const parsed=normalizeQuestions(raw||[]);
  if(!parsed.length){
    if(info.headers||info.expected){
      state.captureReport=makeCaptureReport(info,parsed,null,state.questions.length,state.deduplicate);
      renderCaptureReport();await saveState();
    }
    alert("没有识别到题目。可以先试试示例，或按 README 里的格式整理一下。");
    return;
  }
  const merged=mergeQuestionsDetailed(append?state.questions:[],parsed,state.deduplicate);
  state.questions=merged.questions;
  state.captureReport=makeCaptureReport(info,parsed,merged,state.questions.length,state.deduplicate);
  renderCaptureReport();setCaptureStatus(captureReportSummary(state.captureReport));
  state.currentId=state.questions[0]?.id||null;state.checked=false;
  els.importText.value="";els.appendText.value="";
  await persistAndRender();
}

async function importRecalls() {
  state.metadata = currentMetadata();
  const parsed = parseRecalls(els.recallText.value);
  if (!parsed.length) {
    alert("没有识别到回忆题。可以只写题干关键词、选项、答案或考点，每题之间空一行。");
    return;
  }

  const before = state.recalls.length;
  state.recalls = mergeRecalls(state.recalls, parsed);
  const added = state.recalls.length - before;
  els.recallText.value = "";
  await persistAndRender();
  setCaptureStatus(added ? `已导入 ${added} 条回忆题。` : "这些回忆题已经导入过了。");
}

function parseRecalls(input) {
  const text = input.trim();
  if (!text) return [];

  try {
    const data = JSON.parse(text);
    const items = Array.isArray(data) ? data : Array.isArray(data.recalls) ? data.recalls : [data];
    return normalizeRecalls(items);
  } catch {
    const blocks = text.split(/\n\s*\n+/).map((block) => block.trim()).filter(Boolean);
    return normalizeRecalls(blocks.map((block, index) => parseRecallBlock(block, index)));
  }
}

function parseRecallBlock(block, index) {
  const lines = block.split(/\n/).map((line) => line.trim()).filter(Boolean);
  const answerLine = lines.find((line) => isAnswerLine(line));
  const tagLine = lines.find((line) => /^(考点|知识点|标签)[:：]/.test(line));
  const optionLines = [];
  const questionLines = [];

  lines.forEach((line) => {
    if (line === answerLine || line === tagLine) return;
    if (isInlineOption(line)) {
      optionLines.push(line.replace(/^([A-Ha-h])[.、．)]\s*/, (_, letter) => `${letter.toUpperCase()}.`));
      return;
    }
    questionLines.push(line.replace(/^\d+[.、．)]\s*/, ""));
  });

  return {
    id: `recall_${Date.now()}_${index}`,
    question: questionLines.join("\n"),
    options: optionLines,
    answer: answerLine ? stripAnswerPrefix(answerLine) : "",
    tags: tagLine ? tagLine.replace(/^[^:：]+[:：]\s*/, "").split(/[、,，;；\s]+/).filter(Boolean) : [],
    examType: els.examTypeInput.value.trim() || "期末",
    confidence: els.confidenceInput.value || "中",
    contributor: "匿名"
  };
}

function normalizeRecalls(items) {
  const metadata = currentMetadata();
  return items.map((item, index) => {
    const answer = Array.isArray(item.answer) ? item.answer.join("、") : String(item.answer || "").trim();
    const tags = Array.isArray(item.tags) ? item.tags.map(String) : String(item.tags || "").split(/[、,，;；\s]+/).filter(Boolean);
    const question = cleanQuestionText(item.question || item.keyword || item.keywords || item.point || item.content || "");
    const options = Array.isArray(item.options) ? item.options.map(String) : [];
    return {
      id: item.id || `recall_${Date.now()}_${index}`,
      course: item.course || metadata.course,
      semester: item.semester || metadata.semester,
      examType: item.examType || els.examTypeInput.value.trim() || "期末",
      source: item.source || "学生回忆",
      confidence: item.confidence || els.confidenceInput.value || "中",
      question,
      options,
      answer,
      tags,
      contributor: item.contributor || "匿名",
      createdAt: item.createdAt || todayString()
    };
  }).filter((item) => item.question || item.answer || item.tags.length || item.options.length);
}

function mergeRecalls(existing, incoming) {
  const known = new Set(existing.map((item) => recallFingerprint(item)));
  const uniqueIncoming = incoming.filter((item) => {
    const key = recallFingerprint(item);
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });
  return [...existing, ...uniqueIncoming];
}

function recallFingerprint(item) {
  return `${item.course}|${item.semester}|${normalizeComparableText(item.question || item.tags.join(" "))}`.toLowerCase();
}

function parseQuestions(input) {
  const text = input.trim();
  if (!text) return [];

  try {
    const data = JSON.parse(text);
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.questions)) return data.questions;
    if (data.question) return [data];
    return [];
  } catch {
    return parsePlainText(text);
  }
}

function parsePlainText(text) {
  const chaoxingQuestions = parseChaoxingText(text);
  if (chaoxingQuestions.length) return chaoxingQuestions;

  const blocks = text
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks.map((block, index) => {
    const lines = block.split(/\n/).map((line) => line.trim()).filter(Boolean);
    const answerLine = lines.find((line) => /^(答案|正确答案|参考答案)[:：]/.test(line));
    const analysisLine = lines.find((line) => /^(解析|说明)[:：]/.test(line));
    const questionLines = lines.filter((line) => line !== answerLine && line !== analysisLine);
    const options = [];
    const stems = [];

    for (let i = 0; i < questionLines.length; i += 1) {
      const line = questionLines[i];
      const inlineOptionMatch = line.match(/^([A-Ha-h])[.、．)]\s*(.+)$/);
      const splitOptionMatch = line.match(/^([A-Ha-h])[.、．)）]?$/);
      if (inlineOptionMatch) {
        options.push(formatOption(inlineOptionMatch[1], inlineOptionMatch[2]));
      } else if (splitOptionMatch && questionLines[i + 1]) {
        options.push(formatOption(splitOptionMatch[1], questionLines[i + 1]));
        i += 1;
      } else {
        stems.push(line.replace(/^\d+[.、．)]\s*/, ""));
      }
    }

    const rawAnswer = answerLine ? stripAnswerPrefix(answerLine) : "";
    const answer = options.length ? resolveAnswer(rawAnswer, options) : (rawAnswer ? [rawAnswer] : []);
    const type = inferType(answer, options);

    return {
      id: `text_${Date.now()}_${index}`,
      type,
      question: stems.join("\n"),
      options,
      answer,
      analysis: analysisLine ? analysisLine.replace(/^[^:：]+[:：]\s*/, "") : "",
      tags: []
    };
  }).filter((item) => item.question && (item.answer.length || item.options.length));
}

function parseChaoxingText(text, info = {}, paperKey = pagePaperKey("",text)) {
  const lines = String(text).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const startPattern = /^(\d+)[.、．]\s*[（(](单选题|多选题|判断题|填空题|简答题|主观题)[）)]\s*(.*)$/;
  const sectionPattern = /^[一二三四五六七八九十]+[.．、]\s*(单选题|多选题|判断题|填空题|简答题|主观题)(?:\s|[（(]|$)/;
  const answerPattern = /^(?:答案|正确答案|参考答案|标准答案|本题答案|正确选项)\s*[:：]\s*(.*)$/;
  const analysisPattern = /^(?:解析|答案解析|试题解析|说明)\s*[:：]\s*(.*)$/;
  const optionPattern = /^([A-Ha-h])[.、．)）]\s*(.*)$/;
  const questions = [];
  const headers = [], failed = [];
  let hasSection = false;
  let current = null;
  const batchId = Date.now();
  function finish() {
    if (!current) return;
    const { no, type, stems, choices, answers, explanations, knowledge } = current;
    const knowledgePoints = [...new Set(knowledge.map(v=>v.trim()).filter(Boolean))];
    const question = cleanQuestionText(stems.join("\n"));
    const options = choices.filter(choice => choice.text.trim()).map(choice => formatOption(choice.letter, choice.text));
    if (type === "judge" && !options.length) options.push("A.对", "B.错");
    let rawAnswer = answers.join("\n").trim();
    if (type === "blank" && answers.length === 1) rawAnswer = rawAnswer.replace(/^[（(]\s*1\s*[）)]\s*/, "");
    const answer = isTextType(type) ? (rawAnswer ? [rawAnswer] : []) : resolveAnswer(rawAnswer, options);
    if (question && (options.length || isTextType(type))) {
      questions.push({
        id: `chaoxing_${batchId}_${no}_${questions.length}`,
        sourceQuestionNo: Number(no), sourcePaperKey: paperKey,
        sourceOccurrences: [{paperKey,no:Number(no),knowledgePoints}], knowledgePoints,
        type, question, options, answer,
        analysis: explanations.join("\n"),
        tags: ["学习通导入", "整卷预览", typeLabel(type),...knowledgePoints]
      });
    } else {
      failed.push({no:Number(no),reason:!question?"缺少题干":"缺少可识别选项"});
    }
    current = null;
  }
  for (const line of lines) {
    const start = line.match(startPattern);
    if (start) {
      finish();
      headers.push(Number(start[1]));
      current = { no: start[1], type: chaoxingType(start[2]), stems: start[3] ? [start[3]] : [], choices: [], answers: [], explanations: [], knowledge: [], phase: "stem" };
      continue;
    }
    if (sectionPattern.test(line) || /^[一二三四五六七八九十]+[.．、]\s*[^（(]+题\s*[（(]共/.test(line) || /^(?:下一题|上一题|当前题目)/.test(line)) {
      if (/^[一二三四五六七八九十]+[.．、]/.test(line)) hasSection = true;
      finish();
      continue;
    }
    // Unsupported question headers must not be swallowed into a preceding question.
    const unsupported=line.match(/^(\d+)[.、．]\s*[（(]([^）)]+题)[）)]/);
    if(unsupported){finish();headers.push(Number(unsupported[1]));failed.push({no:Number(unsupported[1]),reason:"暂不支持的题型："+unsupported[2]});continue;}
    if (!current) continue;
    const combined = line.match(/^我的答案\s*[:：].*?(正确答案|参考答案|标准答案|本题答案|正确选项)\s*[:：]\s*(.*)$/);
    const answer = line.match(answerPattern);
    const explanation = line.match(analysisPattern);
    if (combined || answer) {
      current.phase = "answer";
      const value = combined ? combined[2] : answer[1];
      if (value) current.answers.push(value);
      continue;
    }
    if (explanation) {
      current.phase = "analysis";
      if (explanation[1]) current.explanations.push(explanation[1]);
      continue;
    }
    const knowledge=line.match(/^知识点\s*[:：]\s*(.*)$/);
    if(knowledge){current.phase="knowledge";if(knowledge[1])current.knowledge.push(knowledge[1]);continue;}
    if (/^我的答案\s*[:：]/.test(line) || /^(?:难易度|得分|分值|教师评语)\s*[:：]/.test(line) || /^AI讲解$/.test(line)) {
      current.phase = "metadata";
      continue;
    }
    if (isChaoxingNoise(line)) continue;
    if (current.phase === "metadata") continue;
    if(current.phase==="knowledge"){current.knowledge.push(line);continue;}
    if (current.phase === "answer") {
      current.answers.push(line);
      continue;
    }
    if (current.phase === "analysis") {
      current.explanations.push(line);
      continue;
    }
    const option = !isTextType(current.type) && (line.match(optionPattern) || line.match(/^([A-Ha-h])$/));
    if (option) {
      current.phase = "options";
      current.choices.push({ letter: option[1], text: option[2] || "" });
    } else if (current.phase === "options") {
      const choice = current.choices[current.choices.length - 1];
      choice.text += (choice.text ? "\n" : "") + line;
    } else {
      current.stems.push(line);
    }
  }
  finish();
  const declared=Number(String(text).match(/题量\s*[:：]\s*(\d+)/)?.[1]||0);
  info.headers=headers.length;
  info.expected=hasSection||headers.length>1?Math.max(declared,headers.length):headers.length||declared;
  info.failed=failed;
  return questions;
}

function chaoxingType(label) {
  if (label === "多选题") return "multiple";
  if (label === "判断题") return "judge";
  if (label === "填空题") return "blank";
  if (label === "简答题" || label === "主观题") return "text";
  return "single";
}

function formatOption(letter, text) {
  return `${letter.toUpperCase()}.${String(text).trim().replace(/^[A-Ha-h][.、．)]\s*/, "")}`;
}

function isAnswerLine(line) {
  return /^(答案|正确答案|参考答案|标准答案|本题答案|正确选项)[:：]/.test(line);
}

function stripAnswerPrefix(line) {
  return line.replace(/^(答案|正确答案|参考答案|标准答案|本题答案|正确选项)[:：]\s*/, "").trim();
}

function isAnalysisLine(line) {
  return /^(解析|答案解析|试题解析|说明)[:：]/.test(line);
}

function stripAnalysisPrefix(line) {
  return line.replace(/^(解析|答案解析|试题解析|说明)[:：]\s*/, "").trim();
}

function cleanQuestionText(value) {
  return String(value)
    .split(/\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^收藏$/.test(line))
    .join("\n")
    .trim();
}

function isOptionLetter(line) {
  return /^[A-Ha-h]$/.test(line);
}

function isInlineOption(line) {
  return /^[A-Ha-h][.、．)]\s*.+$/.test(line);
}

function isQuestionBoundary(line) {
  return /^(\d+)\.\s*\((单选题|多选题|判断题|填空题|简答题|主观题)\)/.test(line)
    || /^下一题$|^上一题$|^当前题目/.test(line)
    || /^[一二三四五六七八九十]、\s*(单选题|多选题|判断题|填空题|简答题|主观题)/.test(line);
}

function isChaoxingNoise(line) {
  return /^整卷预览$|^考试$|^姓名[:：]/.test(line)
    || /^学号[:：]|^题量[:：]|^考试时间[:：]/.test(line)
    || /^已作答$|^未作答$/.test(line)
    || /^收藏$/.test(line)
    || /^[\u4e00-\u9fa5]{2,}\d{8,}$/.test(line)
    || /^\d+'\s*\d+''$/.test(line);
}

function resolveAnswer(rawAnswer, options) {
  if (!rawAnswer) return [];
  const value = String(rawAnswer).trim();

  if (options.length) {
    const exactOption = options.find((option) => option.trim() === value);
    if (exactOption) return [exactOption];

    const exactOptionText = options.find((option) => {
      return option.replace(/^[A-Ha-h][.、．)]\s*/, "").trim() === value;
    });
    if (exactOptionText) return [exactOptionText];
  }

  if (/^[A-Ha-h\s,，、;；|]+$/.test(value) && options.length) {
    const letters = value.match(/[A-Ha-h]/g);
    return [...new Set(letters.map((letter) => options[letter.toUpperCase().charCodeAt(0) - 65]).filter(Boolean))];
  }

  return value
    .split(/[|,，、;；]/)
    .map((item) => item.trim())
    .map((item) => normalizeAnswerItem(item, options))
    .filter(Boolean);
}

function normalizeAnswerItem(item, options) {
  if (!options.length) return item;

  const letterOption = item.match(/^([A-Ha-h])(?:[.、．)]\s*)?(.+)?$/);
  if (letterOption) {
    const option = options[letterOption[1].toUpperCase().charCodeAt(0) - 65];
    if (option) return option;
  }

  const directMatch = options.find((option) => option === item);
  if (directMatch) return directMatch;

  const textMatch = options.find((option) => {
    return option.replace(/^[A-Ha-h][.、．)]\s*/, "").trim() === item;
  });
  return textMatch || item;
}

function inferType(answer, options) {
  if (options.length === 2 && options.some((item) => /^(正确|错误|对|错|true|false)$/i.test(item))) {
    return "judge";
  }
  if (answer.length > 1) return "multiple";
  if (options.length) return "single";
  return "blank";
}

function normalizeQuestions(questions) {
  return questions.map((question, index) => {
    const metadata = state.metadata || DEFAULT_META;
    const options = Array.isArray(question.options) ? question.options.map(String) : [];
    const answerInput = Array.isArray(question.answer) ? question.answer.map(String) : [String(question.answer || "")].filter(Boolean);
    const explicitType = normalizeType(question.type);
    const answer = isTextType(explicitType) ? answerInput.map(item => item.trim()).filter(Boolean) : answerInput.flatMap((item) => resolveAnswer(item, options));
    const type = explicitType || inferType(answer, options);
    const tags = Array.isArray(question.tags) ? question.tags.map(String) : [];
    const knowledgePoints=[...new Set((Array.isArray(question.knowledgePoints)?question.knowledgePoints:[]).map(String).map(x=>x.trim()).filter(Boolean))];
    const typeTag = typeLabel(type);
    return {
      id: question.id || `q_${Date.now()}_${index}`,
      ...(Number.isInteger(question.sourceQuestionNo) ? { sourceQuestionNo: question.sourceQuestionNo } : {}),
      ...(validPaperKey(question.sourcePaperKey)?{sourcePaperKey:question.sourcePaperKey}:{}),
      sourceOccurrences:mergeOccurrences([],question.sourceOccurrences),knowledgePoints,
      type,
      course: question.course || metadata.course,
      semester: question.semester || metadata.semester,
      source: question.source || metadata.source || DEFAULT_META.source,
      question: cleanQuestionText(question.question || ""),
      options,
      answer,
      analysis: String(question.analysis || ""),
      tags: [...new Set([typeTag, ...tags,...knowledgePoints])],
      createdAt: question.createdAt || todayString()
    };
  }).filter((question) => question.question && (question.answer.length || question.options.length || isTextType(question.type)));
}

function validPaperKey(k){return typeof k==="string"&&/^paper-[0-9a-f]{16}$/.test(k);}
function mergeOccurrences(left,right) {
  const map=new Map();
  for(const row of [...(Array.isArray(left)?left:[]),...(Array.isArray(right)?right:[])]){
    if(!row||!Number.isInteger(row.no)||row.no<1||!validPaperKey(row.paperKey))continue;
    const key=row.paperKey+":"+row.no;
    const knowledge=Array.isArray(row.knowledgePoints)?row.knowledgePoints.map(String).map(s=>s.trim()).filter(Boolean):[];
    map.set(key,{paperKey:row.paperKey,no:row.no,knowledgePoints:[...new Set([...(map.get(key)?.knowledgePoints||[]),...knowledge])]});
  }
  return [...map.values()];
}
function mergeQuestions(existing,incoming,deduplicate=true){
  return mergeQuestionsDetailed(existing,incoming,deduplicate).questions;
}
function mergeQuestionsDetailed(existing,incoming,deduplicate=true){
  const merged=[...existing],ids=new Set(existing.map(q=>q.id)),duplicates=[];
  let added=0,alreadyExisting=0;
  const compatible=(a,b)=>!(a.answer||[]).length||!(b.answer||[]).length||JSON.stringify([...a.answer].sort())===JSON.stringify([...b.answer].sort());
  const sameCourse=(a,b)=>a.course===b.course&&a.semester===b.semester;
  const samePrimary=(a,b)=>Number.isInteger(a.sourceQuestionNo)&&a.sourceQuestionNo===b.sourceQuestionNo&&(!a.sourcePaperKey||!b.sourcePaperKey||a.sourcePaperKey===b.sourcePaperKey);
  for(const question of incoming){
    const key=fingerprint(question);
    const matches=item=>sameCourse(item,question)&&fingerprint(item)===key&&compatible(item,question);
    // A merged alias is NOT a retained primary occurrence. Turning deduplication
    // off and recapturing therefore restores rows for distinct source numbers.
    let index=merged.findIndex(item=>matches(item)&&(samePrimary(item,question)||(!Number.isInteger(question.sourceQuestionNo)&&item.id===question.id)));
    let isDuplicate=false;
    if(index<0&&deduplicate){index=merged.findIndex(matches);isDuplicate=index>=0;}
    if(index<0&&isTextType(question.type)&&question.answer.length){
      const candidates=merged.map((item,i)=>({item,i})).filter(({item})=>
        sameCourse(item,question)&&item.type===question.type&&!(item.answer||[]).length&&
        (deduplicate||samePrimary(item,question))&&item.question.startsWith(question.question+"\n")&&
        /^(?:我的答案|正确答案|知识点|难易度)\s*[:：]/.test(item.question.slice(question.question.length+1))&&
        (item.tags||[]).includes("学习通导入"));
      if(candidates.length===1)index=candidates[0].i;
    }
    if(index<0){
      let id=question.id||"q_"+Date.now();const root=id;
      for(let i=1;ids.has(id);i++)id=root+"_"+i;
      ids.add(id);merged.push({...question,id});added++;continue;
    }
    const previous=merged[index];
    if(isDuplicate)duplicates.push({no:question.sourceQuestionNo??null,sameAs:previous.sourceQuestionNo??null,question:question.question});
    else alreadyExisting++;
    const sourceOccurrences=mergeOccurrences(previous.sourceOccurrences,question.sourceOccurrences);
    const knowledgePoints=[...new Set([...(previous.knowledgePoints||[]),...(question.knowledgePoints||[]),...sourceOccurrences.flatMap(o=>o.knowledgePoints)])];
    const repair=!(previous.answer||[]).length&&question.answer.length;
    merged[index]={...previous,
      ...(repair?{question:question.question,options:question.options,answer:question.answer}:{}),
      sourceQuestionNo:previous.sourceQuestionNo??question.sourceQuestionNo,
      sourcePaperKey:previous.sourcePaperKey||(samePrimary(previous,question)||!Number.isInteger(previous.sourceQuestionNo)?question.sourcePaperKey:undefined),
      sourceOccurrences,knowledgePoints,tags:[...new Set([...(previous.tags||[]),...(question.tags||[]),...knowledgePoints])],
      analysis:previous.analysis||question.analysis||""};
  }
  return {questions:merged,added,existing:alreadyExisting,duplicates};
}

function fingerprint(question) {
  return JSON.stringify([question.type, question.question.trim().toLowerCase(), question.options || []]);
}

function render() {
  syncModeButtons();
  renderAnalysis();
  const pool = getQuestionPool();
  const current = getCurrentQuestion(pool);
  const total = state.questions.length;
  const done = Object.values(state.progress).filter((item) => item.attempts > 0).length;
  const wrong = Object.values(state.progress).filter((item) => item.wrong > 0).length;

  els.bankSummary.textContent = total
    ? `${total} 题 · 当前 ${pool.length} 题 · 已练 ${done} 题 · 错题 ${wrong} 题`
    : "未导入题库";
  els.emptyState.classList.toggle("is-hidden", total > 0);
  els.practiceView.classList.toggle("is-hidden", total === 0);

  if (!total) return;
  if (!current) {
    renderNoQuestion(pool);
    return;
  }
  renderQuestion(current, pool);
  renderActiveFilter(pool);
}

function renderAnalysis() {
  const data = analyzeQuestionBank();
  els.analysisStats.innerHTML = "";
  els.typeAnalysis.innerHTML = "";
  els.tagAnalysis.innerHTML = "";
  els.keywordAnalysis.innerHTML = "";
  els.topQuestionAnalysis.innerHTML = "";

  [
    ["总题量", `${data.total}`],
    ["回忆题", `${data.recallCount}`],
    ["答案覆盖", `${data.answerRate}%`],
    ["已练习", `${data.attempted}`],
    ["错题", `${data.wrong}`]
  ].forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "stat-card";
    item.innerHTML = `<span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>`;
    els.analysisStats.append(item);
  });

  renderBarList(els.typeAnalysis, data.typeEntries);
  renderBarList(els.tagAnalysis, data.tagEntries);
  renderKeywordList(els.keywordAnalysis, data.keywordEntries);
  renderTopQuestionList(els.topQuestionAnalysis, data.frequencyEntries.slice(0, 10));
}

function renderBarList(container, entries) {
  if (!entries.length) {
    container.innerHTML = `<p class="muted-line">暂无数据</p>`;
    return;
  }

  entries.forEach((entry) => {
    const row = document.createElement("button");
    row.className = "bar-row";
    row.type = "button";
    row.innerHTML = `
      <div class="bar-label">
        <span>${escapeHtml(entry.label)}</span>
        <strong>${entry.count} · ${entry.percent}%</strong>
      </div>
      <div class="bar-track"><span style="width: ${entry.percent}%"></span></div>
    `;
    row.addEventListener("click", () => applyTopicFilter(entry.label, "知识点"));
    container.append(row);
  });
}

function renderKeywordList(container, entries) {
  if (!entries.length) {
    container.innerHTML = `<p class="muted-line">暂无数据</p>`;
    return;
  }

  entries.forEach((entry) => {
    const item = document.createElement("button");
    item.className = "keyword-chip";
    item.type = "button";
    item.textContent = `${entry.label} ${entry.count}`;
    item.addEventListener("click", () => applyTopicFilter(entry.label, "关键词"));
    container.append(item);
  });
}

function renderTopQuestionList(container, entries) {
  if (!entries.length) {
    container.innerHTML = `<p class="muted-line">暂无数据</p>`;
    return;
  }

  entries.forEach((entry, index) => {
    const item = document.createElement("button");
    item.className = "top-question";
    item.type = "button";
    item.innerHTML = `
      <strong>${index + 1}. ${escapeHtml(entry.question.question)}</strong>
      <span>考频分 ${entry.score} · 重复 ${entry.exactCount} · 相似 ${entry.similarCount} · 同知识点 ${entry.topicCount}</span>
      <small>${escapeHtml([...entry.tags, ...entry.terms].join("、") || "暂无知识点")}</small>
    `;
    item.addEventListener("click", () => jumpToQuestion(entry.question.id));
    container.append(item);
  });
}

function analyzeQuestionBank() {
  const total = state.questions.length;
  const progressItems = Object.values(state.progress);
  const answered = state.questions.filter((question) => question.answer.length > 0).length;
  const attempted = progressItems.filter((item) => item.attempts > 0).length;
  const wrong = progressItems.filter((item) => item.wrong > 0).length;
  const favorite = progressItems.filter((item) => item.favorite).length;

  const typeCounts = countBy(state.questions, (question) => typeLabel(question.type));
  const tagCounts = countTags(state.questions);
  const keywordCounts = countKeywords(state.questions);
  const frequencyEntries = buildFrequencyEntries();

  return {
    total,
    recallCount: state.recalls.length,
    answered,
    answerRate: total ? Math.round((answered / total) * 100) : 0,
    attempted,
    wrong,
    favorite,
    typeEntries: toAnalysisEntries(typeCounts, total),
    tagEntries: toAnalysisEntries(tagCounts, Math.max(1, state.questions.length)).slice(0, 12),
    keywordEntries: toAnalysisEntries(keywordCounts, Math.max(1, state.questions.length)).slice(0, 18),
    frequencyEntries
  };
}

function countBy(items, getKey) {
  return items.reduce((result, item) => {
    const key = getKey(item);
    if (!key) return result;
    result[key] = (result[key] || 0) + 1;
    return result;
  }, {});
}

function countTags(questions) {
  const ignored = new Set(["学习通导入", "整卷预览", "单选题", "多选题", "判断题", "填空题", "主观题", "题目"]);
  const counts = {};

  questions.forEach((question) => {
    (question.tags || []).forEach((tag) => {
      if (!tag || ignored.has(tag)) return;
      counts[tag] = (counts[tag] || 0) + 1;
    });
  });

  return Object.keys(counts).length ? counts : countKeywords(questions);
}

function countKeywords(questions) {
  const counts = {};
  const terms = getKnowledgeTerms();

  questions.forEach((question) => {
    const text = `${question.question} ${question.options.join(" ")}`;
    terms.forEach((term) => {
      const matches = text.match(new RegExp(term, "g"));
      if (matches) counts[term] = (counts[term] || 0) + matches.length;
    });
  });

  if (Object.keys(counts).length) return counts;

  questions.forEach((question) => {
    extractFallbackKeywords(`${question.question} ${question.options.join(" ")}`).forEach((term) => {
      counts[term] = (counts[term] || 0) + 1;
    });
  });

  return counts;
}

function getKnowledgeTerms() {
  return [
    "马克思主义", "唯物主义", "唯心主义", "辩证法", "实践", "认识", "真理", "价值",
    "矛盾", "生产力", "生产关系", "经济基础", "上层建筑", "资本主义", "社会主义",
    "共产主义", "剩余价值", "劳动力", "商品", "货币", "垄断", "人民群众", "社会存在",
    "社会意识", "人工智能", "科学技术", "国家", "自由", "规律", "意识", "物质",
    "历史唯物主义", "辩证唯物主义", "世界观", "方法论", "绝对真理", "相对真理",
    "感性认识", "理性认识", "社会形态", "社会基本矛盾", "阶级斗争", "无产阶级",
    "资产阶级", "经济危机", "价值规律", "使用价值", "交换价值", "劳动二重性",
    "抽象劳动", "具体劳动", "资本积累", "国家垄断资本主义", "金融资本", "平均利润",
    "共产主义社会", "社会主义社会", "群众路线", "主要矛盾", "矛盾特殊性",
    "矛盾普遍性", "质变", "量变", "否定之否定", "辩证否定", "客观规律",
    "主观能动性", "物质生产方式", "生产资料所有制", "人的本质", "人的自由发展"
  ];
}

function extractFallbackKeywords(text) {
  const stopwords = new Set(["下列", "以下", "一个", "一种", "说明", "认为", "属于", "的是", "不是", "可以", "这个", "这些"]);
  return [...String(text).matchAll(/[\u4e00-\u9fa5]{2,}/g)]
    .flatMap((match) => {
      const value = match[0];
      const terms = [];
      for (let i = 0; i < value.length - 1; i += 2) {
        terms.push(value.slice(i, i + 2));
      }
      return terms;
    })
    .filter((term) => term.length >= 2 && !stopwords.has(term));
}

function toAnalysisEntries(counts, total) {
  return Object.entries(counts)
    .map(([label, count]) => ({
      label,
      count,
      percent: total ? Math.round((count / total) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "zh-CN"));
}

function buildFrequencyEntries() {
  const tagCounts = countTags(state.questions);
  const keywordCounts = countKeywords(state.questions);

  return state.questions.map((question) => {
    const questionText = frequencyText(question);
    const questionKey = normalizeComparableText(questionText);
    const questionTerms = extractKnowledgeTerms(questionText);
    const questionTags = (question.tags || []).filter((tag) => !ignoredAnalysisTags().has(tag));

    const duplicateQuestions = state.questions.filter((item) => item.id !== question.id
      && normalizeComparableText(frequencyText(item)) === questionKey).length;
    const exactRecalls = state.recalls.filter((recall) => normalizeComparableText(frequencyText(recall)) === questionKey).length;
    const similarRecalls = state.recalls.filter((recall) => {
      const recallKey = normalizeComparableText(frequencyText(recall));
      return recallKey && recallKey !== questionKey && isSimilarText(questionText, frequencyText(recall));
    }).length;
    const topicRecalls = state.recalls.filter((recall) => sharesTopic(question, recall, questionTerms, questionTags)).length;
    const recentWeight = state.recalls
      .filter((recall) => recallMatchesQuestion(question, recall, questionTerms, questionTags))
      .reduce((score, recall) => score + recallConfidenceWeight(recall), 0);
    const knowledgeHotness = Math.max(
      ...questionTags.map((tag) => tagCounts[tag] || 0),
      ...questionTerms.map((term) => keywordCounts[term] || 0),
      0
    );
    const keywordHotness = questionTerms.reduce((sum, term) => sum + (keywordCounts[term] || 0), 0);

    const exactCount = 1 + duplicateQuestions + exactRecalls;
    const score = exactCount * 40
      + Math.min(knowledgeHotness, 20) * 30
      + Math.min(keywordHotness, 30) * 20
      + Math.min(recentWeight, 10) * 10
      + similarRecalls * 25
      + topicRecalls * 12;

    return {
      question,
      score,
      exactCount,
      similarCount: similarRecalls,
      topicCount: topicRecalls,
      terms: questionTerms,
      tags: questionTags,
      level: score >= 180 ? "必背题" : score >= 100 ? "高频题" : score >= 50 ? "普通题" : "潜在题"
    };
  }).sort((a, b) => b.score - a.score || b.exactCount - a.exactCount);
}

function ignoredAnalysisTags() {
  return new Set(["学习通导入", "整卷预览", "单选题", "多选题", "判断题", "填空题", "主观题", "题目"]);
}

function frequencyText(item) {
  return `${item.question || ""} ${(item.options || []).join(" ")} ${(item.tags || []).join(" ")}`;
}

function normalizeComparableText(value) {
  return String(value)
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "")
    .toLowerCase();
}

function extractKnowledgeTerms(text) {
  return getKnowledgeTerms().filter((term) => String(text).includes(term));
}

function isSimilarText(left, right) {
  const leftTerms = new Set(extractComparableTokens(left));
  const rightTerms = new Set(extractComparableTokens(right));
  if (!leftTerms.size || !rightTerms.size) return false;
  const overlap = [...leftTerms].filter((term) => rightTerms.has(term)).length;
  const ratio = overlap / Math.min(leftTerms.size, rightTerms.size);
  return overlap >= 2 && ratio >= 0.35;
}

function extractComparableTokens(text) {
  const known = extractKnowledgeTerms(text);
  if (known.length) return known;
  return extractFallbackKeywords(text).slice(0, 12);
}

function sharesTopic(question, recall, questionTerms, questionTags) {
  const recallTags = recall.tags || [];
  const recallTerms = extractKnowledgeTerms(frequencyText(recall));
  return questionTags.some((tag) => recallTags.includes(tag))
    || questionTerms.some((term) => recallTerms.includes(term));
}

function recallMatchesQuestion(question, recall, questionTerms, questionTags) {
  const questionText = frequencyText(question);
  const recallText = frequencyText(recall);
  return normalizeComparableText(questionText) === normalizeComparableText(recallText)
    || isSimilarText(questionText, recallText)
    || sharesTopic(question, recall, questionTerms, questionTags);
}

function recallConfidenceWeight(recall) {
  const confidence = { 高: 3, 中: 2, 低: 1 }[recall.confidence] || 1;
  const sameSemester = recall.semester === state.metadata.semester ? 2 : 0;
  return confidence + sameSemester;
}

function jumpToQuestion(questionId) {
  state.mode = "all";
  state.filter = null;
  state.currentId = questionId;
  state.checked = false;
  persistAndRender();
}

function jumpToInputIndex() {
  const pool = getQuestionPool();
  if (!pool.length) return;
  const index = clampNumber(Number(els.jumpInput.value), 1, pool.length, 1) - 1;
  state.currentId = pool[index].id;
  state.checked = false;
  persistAndRender();
}

function applyTopicFilter(label, kind) {
  state.filter = { label, kind };
  const pool = getQuestionPool();
  state.currentId = pool[0]?.id || null;
  state.checked = false;
  persistAndRender();
}

function clearActiveFilter() {
  state.filter = null;
  const pool = getQuestionPool();
  state.currentId = pool[0]?.id || null;
  state.checked = false;
  persistAndRender();
}

function renderActiveFilter(pool) {
  const active = Boolean(state.filter);
  els.filterNotice.classList.toggle("is-hidden", !active);
  if (!active) return;
  const label = state.filter.type === "top"
    ? `${state.filter.kind}：${state.filter.label}`
    : `${state.filter.kind}：${state.filter.label}`;
  els.filterText.textContent = `${label} · ${pool.length} 题`;
}

function questionMatchesFilter(question, filter) {
  if (filter.type === "top") {
    return Array.isArray(filter.ids) && filter.ids.includes(question.id);
  }
  const label = filter.label;
  const text = `${question.question} ${(question.options || []).join(" ")} ${(question.tags || []).join(" ")}`;
  return (question.tags || []).includes(label) || text.includes(label);
}

function syncModeButtons() {
  els.modeButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.mode === state.mode);
  });
}

function getQuestionPool() {
  let pool = state.questions;
  if (state.mode === "wrong") {
    pool = pool.filter((question) => (state.progress[question.id]?.wrong || 0) > 0);
  }
  if (state.mode === "favorite") {
    pool = pool.filter((question) => state.progress[question.id]?.favorite);
  }
  if (state.filter) {
    pool = pool.filter((question) => questionMatchesFilter(question, state.filter));
  }
  return pool;
}

function getCurrentQuestion(pool) {
  if (!pool.length) return null;
  return pool.find((question) => question.id === state.currentId) || pool[0];
}

function renderNoQuestion() {
  els.questionCounter.textContent = "0 / 0";
  els.jumpInput.value = "1";
  els.jumpInput.max = "1";
  els.questionType.textContent = "暂无题目";
  els.questionText.textContent = state.filter ? "当前筛选下没有题目。" : state.mode === "wrong" ? "现在还没有错题。" : "现在还没有收藏题。";
  els.optionsList.innerHTML = "";
  renderActiveFilter([]);
  els.textAnswer.classList.add("is-hidden");
  els.resultPanel.classList.add("is-hidden");
  els.checkBtn.classList.add("is-hidden");
  els.nextBtn.classList.add("is-hidden");
  els.favoriteBtn.classList.add("is-hidden");
}

function renderQuestion(question, pool) {
  const index = pool.findIndex((item) => item.id === question.id) + 1;
  const progress = state.progress[question.id] || {};
  els.questionCounter.textContent = `${index} / ${pool.length}`;
  els.jumpInput.value = String(index);
  els.jumpInput.max = String(pool.length);
  els.questionType.textContent = typeLabel(question.type) + (sourceNumberLabel(question) ? " · 原题 " + sourceNumberLabel(question) : "");
  els.questionText.textContent = question.question;
  renderTags(question);
  els.favoriteBtn.textContent = progress.favorite ? "取消收藏" : "收藏";
  els.checkBtn.textContent = question.answer.length ? "判题" : "记录作答";
  els.favoriteBtn.classList.remove("is-hidden");
  els.checkBtn.classList.toggle("is-hidden", state.checked);
  els.nextBtn.classList.remove("is-hidden");
  els.resultPanel.classList.toggle("is-hidden", !state.checked);

  renderAnswerArea(question);

  if (state.checked) {
    const hasAnswer = question.answer.length > 0;
    const isCorrect = Boolean(progress.lastCorrect);
    els.resultPanel.classList.toggle("is-wrong", hasAnswer && !isCorrect);
    els.resultTitle.textContent = hasAnswer ? (isCorrect ? "回答正确" : "再看一眼") : "已记录";
    els.answerText.textContent = hasAnswer ? `答案：${question.answer.join("、")}` : "这道题还没有导入答案。";
    els.analysisText.textContent = question.analysis ? `解析：${question.analysis}` : "解析：暂无";
  }
}

function renderAnswerArea(question) {
  els.optionsList.innerHTML = "";
  els.textAnswer.value = "";
  const isText = isTextType(question.type) || question.options.length === 0;
  els.textAnswer.classList.toggle("is-hidden", !isText);
  els.optionsList.classList.toggle("is-hidden", isText);

  if (isText) return;

  const inputType = question.type === "multiple" ? "checkbox" : "radio";
  question.options.forEach((option, index) => {
    const id = `option_${index}`;
    const label = document.createElement("label");
    label.className = "option-row";
    label.innerHTML = `
      <input id="${id}" name="answer" type="${inputType}" value="${escapeHtml(option)}">
      <span>${escapeHtml(option)}</span>
    `;
    els.optionsList.append(label);
  });
}

function checkAnswer() {
  const current = getCurrentQuestion(getQuestionPool());
  if (!current) return;

  const selected = readUserAnswer(current);
  if (!selected.length) {
    alert("先选一个答案再判题。");
    return;
  }

  const hasAnswer = current.answer.length > 0;
  const correct = hasAnswer ? sameAnswer(selected, current.answer) : null;
  const item = state.progress[current.id] || { attempts: 0, correct: 0, wrong: 0, favorite: false };
  item.attempts += 1;
  item.correct += correct === true ? 1 : 0;
  item.wrong += correct === false ? 1 : 0;
  item.lastCorrect = correct;
  state.progress[current.id] = item;
  state.checked = true;
  persistAndRender();
}

function readUserAnswer(question) {
  if (isTextType(question.type) || question.options.length === 0) {
    return [els.textAnswer.value.trim()].filter(Boolean);
  }
  return [...els.optionsList.querySelectorAll("input:checked")].map((input) => input.value);
}

function renderTags(question) {
  const tags = [...new Set([typeLabel(question.type), ...(question.tags || [])])];
  els.questionTags.innerHTML = "";
  tags.forEach((tag) => {
    const item = document.createElement("span");
    item.className = "tag";
    item.textContent = tag;
    els.questionTags.append(item);
  });
}

function isTextType(type) {
  return type === "text" || type === "blank";
}

function sameAnswer(userAnswer, correctAnswer) {
  const clean = (items) => items.map((item) => item.trim().toLowerCase()).sort();
  return JSON.stringify(clean(userAnswer)) === JSON.stringify(clean(correctAnswer));
}

function toggleFavorite() {
  const current = getCurrentQuestion(getQuestionPool());
  if (!current) return;
  const item = state.progress[current.id] || { attempts: 0, correct: 0, wrong: 0, favorite: false };
  item.favorite = !item.favorite;
  state.progress[current.id] = item;
  persistAndRender();
}

function pickNextQuestion(currentId) {
  const pool = getQuestionPool();
  if (!pool.length) return null;
  if (!currentId) return pool[Math.floor(Math.random() * pool.length)];
  const candidates = pool.filter((question) => question.id !== currentId);
  return candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : pool[0];
}

function typeLabel(type) {
  return {
    single: "单选题",
    multiple: "多选题",
    judge: "判断题",
    blank: "填空题",
    text: "主观题"
  }[type] || "题目";
}

function normalizeType(type) {
  return {
    single: "single",
    multiple: "multiple",
    judge: "judge",
    blank: "blank",
    text: "text",
    "单选题": "single",
    "多选题": "multiple",
    "判断题": "judge",
    "填空题": "blank",
    "简答题": "text",
    "主观题": "text"
  }[type] || "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function persistAndRender() {
  await saveState();
  render();
}

function loadState() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORE_KEY, (data) => resolve(data[STORE_KEY] || {}));
  });
}

function saveState() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({
      [STORE_KEY]: {
        questions: state.questions,
        recalls: state.recalls,
        metadata: state.metadata,
        progress: state.progress,
        mode: state.mode,
        filter: state.filter,
        currentId: state.currentId,
        deduplicate: state.deduplicate,
        captureReport: state.captureReport
      }
    }, () => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve();
    });
  });
}
