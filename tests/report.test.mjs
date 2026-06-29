import test from "node:test";
import assert from "node:assert/strict";

import { buildMarkdownReport } from "../src/report.mjs";

test("buildMarkdownReport includes score, risks, questions, and optimized resume", () => {
  const markdown = buildMarkdownReport({
    score: 82,
    grade: "高",
    mode: "deterministic",
    matchedKeywords: ["python", "数据分析"],
    missingKeywords: ["rag"],
    risks: ["JD 提到 RAG，但简历没有可信证据。"],
    questions: ["你是否做过 RAG 项目？如果有，请补充业务场景和指标。"],
    suggestions: ["把 Python 项目成果放到项目经历第一条。"],
    optimizedMarkdown: "## 优化版简历\n- 使用 Python 搭建指标看板。",
    evidenceNotes: ["保留原简历中的 18% 转化率提升。"],
  });

  assert.match(markdown, /# AI 简历助手分析报告/);
  assert.match(markdown, /匹配分：82\/100/);
  assert.match(markdown, /JD 提到 RAG/);
  assert.match(markdown, /你是否做过 RAG 项目/);
  assert.match(markdown, /优化版简历/);
});
