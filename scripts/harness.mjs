import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { createAppServer } from "../server.mjs";

const jdText = await readFile(new URL("../samples/jd.txt", import.meta.url), "utf8");
const resumeText = await readFile(new URL("../samples/resume.txt", import.meta.url), "utf8");

const server = createAppServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

try {
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jdText, resumeText, useAI: false }),
  });

  assert.equal(response.status, 200, "analysis endpoint should return 200");
  const result = await response.json();
  assert.equal(result.mode, "deterministic");
  assert.equal(typeof result.score, "number");
  assert.ok(result.score >= 60, "sample should score at least 60");
  assert.ok(result.matchedKeywords.length >= 4, "sample should match several JD keywords");
  assert.ok(Array.isArray(result.missingKeywords));
  assert.match(result.optimizedMarkdown, /优化版简历/);
  assert.ok(result.evidenceNotes.some((note) => note.includes("18%")));

  console.log("Harness passed");
  console.log(`Score: ${result.score}/100 (${result.grade})`);
  console.log(`Matched: ${result.matchedKeywords.join(", ")}`);
  console.log(`Missing: ${result.missingKeywords.join(", ") || "none"}`);
} finally {
  await new Promise((resolve) => server.close(resolve));
}
