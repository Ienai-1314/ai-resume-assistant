import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { analyzeResumeAgainstJD } from "./src/analyzer.mjs";
import { maybeEnhanceWithOpenAI } from "./src/openaiAdapter.mjs";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = join(ROOT, "public");

const CONTENT_TYPES = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".txt", "text/plain; charset=utf-8"],
]);

export function createAppServer() {
  return createServer(async (request, response) => {
    try {
      if (request.method === "POST" && request.url === "/api/analyze") {
        await handleAnalyze(request, response);
        return;
      }

      if (request.method === "GET") {
        await serveStatic(request, response);
        return;
      }

      sendJson(response, 405, { error: "Method not allowed" });
    } catch (error) {
      const status = /required|invalid|too large/i.test(error.message) ? 400 : 500;
      sendJson(response, status, { error: error.message });
    }
  });
}

async function handleAnalyze(request, response) {
  const payload = await readJsonBody(request);
  const result = analyzeResumeAgainstJD({
    jdText: payload.jdText,
    resumeText: payload.resumeText,
    useAI: Boolean(payload.useAI),
  });
  const enhanced = await maybeEnhanceWithOpenAI({
    result,
    jdText: payload.jdText,
    resumeText: payload.resumeText,
    useAI: Boolean(payload.useAI),
  });

  sendJson(response, 200, enhanced);
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 200_000) throw new Error("Request body is too large");
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw new Error("Request body must be valid JSON");
  }
}

async function serveStatic(request, response) {
  const url = new URL(request.url, "http://localhost");
  const pathname = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const target = normalize(join(PUBLIC_DIR, pathname));
  if (!target.startsWith(PUBLIC_DIR)) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }

  try {
    const content = await readFile(target);
    response.writeHead(200, {
      "content-type": CONTENT_TYPES.get(extname(target)) ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(content);
  } catch {
    sendJson(response, 404, { error: "Not found" });
  }
}

function sendJson(response, status, payload) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number.parseInt(process.env.PORT ?? "8787", 10);
  createAppServer().listen(port, () => {
    console.log(`AI resume assistant running at http://localhost:${port}`);
  });
}
