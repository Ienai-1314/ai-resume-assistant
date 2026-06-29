const $ = (selector) => document.querySelector(selector);

const jdText = $("#jdText");
const resumeText = $("#resumeText");
const useAI = $("#useAI");
const analyzeButton = $("#analyzeButton");
const sampleButton = $("#sampleButton");
const copyButton = $("#copyButton");

const sample = {
  jdText: `AI 产品经理
岗位要求：
3年以上产品经验，熟悉 Python、RAG、数据分析、A/B 测试。
负责 AI 简历筛选产品的人岗匹配、指标体系和用户增长。`,
  resumeText: `李明｜产品经理
3年 AI 产品经验，负责过简历解析和人岗匹配系统。
使用 Python 与数据分析方法搭建指标看板，推动转化率提升 18%。
熟悉用户增长、需求调研、PRD、A/B测试。
项目经历：招聘助手后台，协同算法与运营团队上线候选人排序策略。`,
};

sampleButton.addEventListener("click", () => {
  jdText.value = sample.jdText;
  resumeText.value = sample.resumeText;
  jdText.focus();
});

analyzeButton.addEventListener("click", async () => {
  setBusy(true);
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jdText: jdText.value,
        resumeText: resumeText.value,
        useAI: useAI.checked,
      }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "分析失败");
    renderResult(body);
  } catch (error) {
    renderError(error);
  } finally {
    setBusy(false);
  }
});

copyButton.addEventListener("click", async () => {
  const text = $("#optimizedMarkdown").textContent;
  if (!text.trim()) return;
  await navigator.clipboard.writeText(text);
  copyButton.textContent = "已复制";
  setTimeout(() => {
    copyButton.textContent = "复制";
  }, 1200);
});

function renderResult(result) {
  $("#modePill").textContent = result.mode === "openai-enhanced" ? "LLM 增强分析" : "本地确定性分析";
  $("#scoreRing").style.setProperty("--score", result.score);
  $("#scoreValue").textContent = result.score;
  $("#gradeLabel").textContent = `${result.grade}匹配`;
  $("#summaryText").textContent = `命中 ${result.matchedKeywords.length} 项，待确认 ${result.missingKeywords.length} 项。`;
  renderChips("#matchedKeywords", result.matchedKeywords);
  renderChips("#missingKeywords", result.missingKeywords);
  renderList("#risks", result.risks);
  renderList("#questions", result.questions);
  $("#optimizedMarkdown").textContent = result.optimizedMarkdown;
}

function renderError(error) {
  $("#gradeLabel").textContent = "无法分析";
  $("#summaryText").textContent = error.message;
  $("#scoreValue").textContent = "--";
  $("#scoreRing").style.setProperty("--score", 0);
}

function renderChips(selector, items) {
  const host = $(selector);
  host.replaceChildren();
  const values = items?.length ? items : ["无"];
  for (const item of values) {
    const chip = document.createElement("span");
    chip.textContent = item;
    host.append(chip);
  }
}

function renderList(selector, items) {
  const host = $(selector);
  host.replaceChildren();
  const values = items?.length ? items : ["暂无"];
  for (const item of values) {
    const li = document.createElement("li");
    li.textContent = item;
    host.append(li);
  }
}

function setBusy(isBusy) {
  analyzeButton.disabled = isBusy;
  analyzeButton.textContent = isBusy ? "分析中" : "分析简历";
}
