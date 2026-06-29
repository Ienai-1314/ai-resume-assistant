export function buildMarkdownReport(result) {
  const lines = [
    "# AI 简历助手分析报告",
    "",
    `- 匹配分：${result.score}/100`,
    `- 匹配等级：${result.grade}`,
    `- 分析模式：${result.mode}`,
    "",
    "## 关键词覆盖",
    "",
    `- 已命中：${formatList(result.matchedKeywords)}`,
    `- 待补充：${formatList(result.missingKeywords)}`,
    "",
    "## 缺口与风险",
    "",
    ...formatBullets(result.risks),
    "",
    "## 补充问题",
    "",
    ...formatBullets(result.questions),
    "",
    "## 优化建议",
    "",
    ...formatBullets(result.suggestions),
    "",
    "## 证据边界",
    "",
    ...formatBullets(result.evidenceNotes),
    "",
    result.optimizedMarkdown,
    "",
    "> 提醒：本工具只帮助真实经历被 JD/ATS 更好读取，不保证通过筛选，也不建议编造经历或规避平台规则。",
  ];

  return lines.join("\n");
}

function formatList(items) {
  return items?.length ? items.join("、") : "无";
}

function formatBullets(items) {
  return items?.length ? items.map((item) => `- ${item}`) : ["- 暂无"];
}
