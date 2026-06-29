import test from "node:test";
import assert from "node:assert/strict";

import { analyzeResumeAgainstJD, extractSignals } from "../src/analyzer.mjs";

const jdText = `
AI 产品经理
岗位要求：3年以上产品经验，熟悉 Python、RAG、数据分析、A/B 测试。
负责 AI 简历筛选产品的人岗匹配、指标体系和用户增长。
`;

const resumeText = `
张三｜产品经理
3年 AI 产品经验，负责过简历解析和人岗匹配系统。
使用 Python 与数据分析方法搭建指标看板，推动转化率提升 18%。
熟悉用户增长、需求调研、PRD、A/B测试。
`;

test("extractSignals finds skills, years, and quantified impact", () => {
  const signals = extractSignals(resumeText);

  assert.equal(signals.years, 3);
  assert.ok(signals.keywords.includes("python"));
  assert.ok(signals.keywords.includes("数据分析"));
  assert.ok(signals.quantifiedImpacts.some((item) => item.includes("18%")));
});

test("analyzeResumeAgainstJD returns deterministic score and keyword gaps", () => {
  const first = analyzeResumeAgainstJD({ jdText, resumeText, useAI: false });
  const second = analyzeResumeAgainstJD({ jdText, resumeText, useAI: false });

  assert.equal(first.score, second.score);
  assert.equal(first.mode, "deterministic");
  assert.ok(first.score >= 70);
  assert.ok(first.matchedKeywords.includes("python"));
  assert.ok(first.missingKeywords.includes("rag"));
  assert.ok(first.questions.length <= 5);
  assert.ok(first.evidenceNotes.length > 0);
});

test("analyzeResumeAgainstJD reports weak inputs clearly", () => {
  assert.throws(
    () => analyzeResumeAgainstJD({ jdText: "", resumeText, useAI: false }),
    /JD text is required/,
  );

  assert.throws(
    () => analyzeResumeAgainstJD({ jdText, resumeText: "", useAI: false }),
    /Resume text is required/,
  );
});
