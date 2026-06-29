const KEYWORD_DEFINITIONS = [
  ["ai", /\bai\b|人工智能|大模型|llm|生成式ai/i],
  ["python", /\bpython\b/i],
  ["javascript", /\bjavascript\b|\bjs\b|node\.?js/i],
  ["java", /\bjava\b/i],
  ["sql", /\bsql\b|数据库查询/i],
  ["rag", /\brag\b|检索增强|知识库问答|向量检索|vector/i],
  ["数据分析", /数据分析|数据洞察|指标分析|经营分析|分析看板/],
  ["a/b测试", /a\s*\/\s*b\s*测试|ab\s*测试|实验平台/i],
  ["人岗匹配", /人岗匹配|岗位匹配|职位匹配|匹配算法/],
  ["简历筛选", /简历筛选|简历解析|简历评估|ats|aihr/i],
  ["用户增长", /用户增长|增长策略|转化率|留存|拉新/],
  ["产品经理", /产品经理|产品负责人|产品规划|prd/i],
  ["项目管理", /项目管理|跨部门|里程碑|交付/],
  ["机器学习", /机器学习|machine learning|ml\b|模型训练/i],
  ["nlp", /\bnlp\b|自然语言处理|文本分类|信息抽取/i],
  ["fastapi", /\bfastapi\b/i],
  ["react", /\breact\b/i],
  ["prompt", /prompt|提示词|提示工程/i],
  ["绩效指标", /指标体系|北极星指标|kpi|okr|转化漏斗/i],
  ["招聘", /招聘|人才|候选人|hr|人力资源/i],
];

const ROLE_KEYWORDS = ["产品经理", "工程师", "运营", "销售", "数据分析师", "设计师", "项目经理"];

export function normalizeText(text) {
  return String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function extractSignals(text) {
  const normalizedText = normalizeText(text);
  const keywords = KEYWORD_DEFINITIONS
    .filter(([, pattern]) => pattern.test(normalizedText))
    .map(([keyword]) => keyword);

  const years = extractYears(normalizedText);
  const quantifiedImpacts = extractQuantifiedImpacts(text);
  const roleKeywords = ROLE_KEYWORDS.filter((role) => normalizedText.includes(role.toLowerCase()));

  return {
    normalizedText,
    keywords: [...new Set(keywords)],
    years,
    quantifiedImpacts,
    roleKeywords,
  };
}

export function analyzeResumeAgainstJD({ jdText, resumeText, useAI = false } = {}) {
  if (!String(jdText ?? "").trim()) {
    throw new Error("JD text is required");
  }
  if (!String(resumeText ?? "").trim()) {
    throw new Error("Resume text is required");
  }

  const jdSignals = extractSignals(jdText);
  const resumeSignals = extractSignals(resumeText);
  const jdKeywords = jdSignals.keywords;
  const resumeKeywords = new Set(resumeSignals.keywords);

  const matchedKeywords = jdKeywords.filter((keyword) => resumeKeywords.has(keyword));
  const missingKeywords = jdKeywords.filter((keyword) => !resumeKeywords.has(keyword));

  const keywordScore = jdKeywords.length
    ? Math.round((matchedKeywords.length / jdKeywords.length) * 45)
    : 20;
  const yearsScore = scoreYears(jdSignals.years, resumeSignals.years);
  const impactScore = Math.min(15, resumeSignals.quantifiedImpacts.length * 7 + (hasActionVerb(resumeText) ? 4 : 0));
  const roleScore = scoreRoleFit(jdSignals, resumeSignals);
  const structureScore = scoreStructure(resumeText);
  const penalty = Math.min(12, missingKeywords.length * 2);

  const score = clamp(keywordScore + yearsScore + impactScore + roleScore + structureScore - penalty, 0, 100);
  const risks = buildRisks({ jdSignals, resumeSignals, missingKeywords });
  const questions = buildQuestions(missingKeywords, risks);
  const suggestions = buildSuggestions(matchedKeywords, missingKeywords, resumeSignals);
  const optimizedMarkdown = buildOptimizedResume({ resumeText, matchedKeywords, missingKeywords, suggestions });
  const evidenceNotes = buildEvidenceNotes(resumeSignals, matchedKeywords);

  return {
    mode: useAI ? "deterministic" : "deterministic",
    score,
    grade: gradeScore(score),
    matchedKeywords,
    missingKeywords,
    risks,
    questions,
    suggestions,
    optimizedMarkdown,
    evidenceNotes,
  };
}

function extractYears(normalizedText) {
  const matches = [...normalizedText.matchAll(/(\d+(?:\.\d+)?)\s*(?:年|years?|yrs?)/gi)];
  const numericYears = matches.map((match) => Number.parseFloat(match[1])).filter(Number.isFinite);
  const chineseYears = [
    ["十", 10],
    ["九", 9],
    ["八", 8],
    ["七", 7],
    ["六", 6],
    ["五", 5],
    ["四", 4],
    ["三", 3],
    ["两", 2],
    ["二", 2],
    ["一", 1],
  ]
    .filter(([word]) => normalizedText.includes(`${word}年`))
    .map(([, value]) => value);

  const all = [...numericYears, ...chineseYears];
  return all.length ? Math.max(...all) : 0;
}

function extractQuantifiedImpacts(text) {
  const chunks = String(text ?? "")
    .split(/[。；;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return chunks.filter((chunk) => /(\d+(?:\.\d+)?\s*%|\d+(?:\.\d+)?\s*(?:万|千|k|w|人|次|个|元|小时|天))/i.test(chunk));
}

function scoreYears(requiredYears, actualYears) {
  if (!requiredYears) return actualYears ? 15 : 10;
  if (actualYears >= requiredYears) return 20;
  if (!actualYears) return 6;
  return Math.max(8, Math.round((actualYears / requiredYears) * 18));
}

function scoreRoleFit(jdSignals, resumeSignals) {
  if (!jdSignals.roleKeywords.length) return 6;
  const resumeRoles = new Set(resumeSignals.roleKeywords);
  return jdSignals.roleKeywords.some((role) => resumeRoles.has(role)) ? 10 : 3;
}

function scoreStructure(resumeText) {
  const text = String(resumeText ?? "");
  let score = 4;
  if (/项目|经历|工作|实习/.test(text)) score += 2;
  if (/技能|工具|技术/.test(text)) score += 2;
  if (/负责|推动|搭建|优化|交付|提升/.test(text)) score += 2;
  return Math.min(score, 10);
}

function hasActionVerb(text) {
  return /负责|推动|搭建|优化|交付|设计|上线|提升|降低|沉淀|协同/.test(String(text ?? ""));
}

function buildRisks({ jdSignals, resumeSignals, missingKeywords }) {
  const risks = [];
  if (jdSignals.years && resumeSignals.years && resumeSignals.years < jdSignals.years) {
    risks.push(`JD 要求约 ${jdSignals.years} 年经验，简历目前显示约 ${resumeSignals.years} 年。`);
  }
  if (jdSignals.years && !resumeSignals.years) {
    risks.push(`JD 提到 ${jdSignals.years} 年经验门槛，但简历没有明确年限证据。`);
  }
  for (const keyword of missingKeywords.slice(0, 6)) {
    risks.push(`JD 提到 ${keyword}，但简历没有可信证据。`);
  }
  if (!resumeSignals.quantifiedImpacts.length) {
    risks.push("简历缺少量化成果，AIHR/ATS 和招聘者较难判断影响力。");
  }
  return risks;
}

function buildQuestions(missingKeywords, risks) {
  const questions = missingKeywords.slice(0, 4).map((keyword) => {
    return `你是否有真实的 ${keyword} 经历？如果有，请补充场景、职责、工具和可验证结果。`;
  });
  if (risks.some((risk) => risk.includes("量化成果"))) {
    questions.push("是否有转化率、效率、收入、成本、规模等真实指标可以补充？");
  }
  return questions.slice(0, 5);
}

function buildSuggestions(matchedKeywords, missingKeywords, resumeSignals) {
  const suggestions = [];
  if (matchedKeywords.length) {
    suggestions.push(`把已命中的 ${matchedKeywords.slice(0, 5).join("、")} 放到简介、技能和项目首屏位置。`);
  }
  if (missingKeywords.length) {
    suggestions.push(`不要直接编造 ${missingKeywords.slice(0, 4).join("、")}；只在你能举出真实项目时补充。`);
  }
  if (resumeSignals.quantifiedImpacts.length) {
    suggestions.push("保留并前置量化成果，用“动作 + 方法 + 指标”表达。");
  } else {
    suggestions.push("为每段核心经历补充可验证指标，例如效率、转化、规模、成本或交付周期。");
  }
  suggestions.push("使用 ATS 友好的纯文本结构，避免复杂表格、图片文字和隐藏关键词。");
  return suggestions;
}

function buildOptimizedResume({ resumeText, matchedKeywords, missingKeywords, suggestions }) {
  const cleanLines = String(resumeText)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const keySummary = matchedKeywords.length
    ? `具备 ${matchedKeywords.slice(0, 6).join("、")} 相关经验，适合围绕目标 JD 强化表达。`
    : "当前简历与 JD 的显性关键词重合较少，需要补充真实项目证据。";
  const caution = missingKeywords.length
    ? `待确认能力：${missingKeywords.slice(0, 6).join("、")}。没有真实证据前不要写入正式简历。`
    : "未发现明显关键词缺口，重点优化结构和成果表达。";

  return [
    "## 优化版简历",
    "",
    "### 个人摘要",
    `- ${keySummary}`,
    `- ${caution}`,
    "",
    "### 经历与项目表达建议",
    ...cleanLines.slice(0, 8).map((line) => `- ${line}`),
    "",
    "### 下一步改写动作",
    ...suggestions.slice(0, 4).map((item) => `- ${item}`),
  ].join("\n");
}

function buildEvidenceNotes(resumeSignals, matchedKeywords) {
  const notes = [];
  if (resumeSignals.years) notes.push(`保留原简历中的 ${resumeSignals.years} 年经验表述。`);
  for (const impact of resumeSignals.quantifiedImpacts.slice(0, 3)) {
    notes.push(`保留量化证据：${impact}`);
  }
  if (matchedKeywords.length) {
    notes.push(`关键词建议来自简历已出现能力：${matchedKeywords.slice(0, 6).join("、")}。`);
  }
  notes.push("没有证据支持的经历被放入风险或补充问题，而不是直接写入优化版简历。");
  return notes;
}

function gradeScore(score) {
  if (score >= 80) return "高";
  if (score >= 60) return "中";
  return "低";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
