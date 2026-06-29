import test from "node:test";
import assert from "node:assert/strict";

import { createAppServer } from "../server.mjs";

test("POST /api/analyze returns structured analysis", async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jdText: "岗位要求：Python、RAG、数据分析，3年以上经验。",
        resumeText: "3年产品经验，使用 Python 和数据分析提升转化率 18%。",
        useAI: false,
      }),
    });

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.mode, "deterministic");
    assert.equal(typeof body.score, "number");
    assert.ok(Array.isArray(body.matchedKeywords));
    assert.ok(Array.isArray(body.missingKeywords));
    assert.match(body.optimizedMarkdown, /优化版简历/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("POST /api/analyze rejects invalid payloads", async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jdText: "", resumeText: "" }),
    });

    assert.equal(response.status, 400);
    const body = await response.json();
    assert.match(body.error, /required/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("GET / serves the local web app", async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /AI 简历助手/);
    assert.match(html, /jdText/);
    assert.match(html, /resumeText/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
