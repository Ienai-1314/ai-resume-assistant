# AI 简历助手

一个可本地运行的 JD 对齐型简历分析工具。它会对比岗位 JD 与用户真实简历，输出 ATS 友好的关键词覆盖、缺口风险、补充问题和优化版 Markdown 简历。

## 特点

- 无依赖 Node.js 22 应用，clone 后无需安装包即可运行测试和服务。
- 无 `OPENAI_API_KEY` 时使用确定性评分，完整可用。
- 有 `OPENAI_API_KEY` 时可选 LLM 增强建议。
- 不保存简历数据，不做保过承诺，不编造经历，不做隐藏关键词。

## 快速开始

```powershell
npm.cmd test
npm.cmd run harness
npm.cmd start
```

打开 `http://localhost:8787`。

如果你的 PowerShell 允许运行 npm 脚本，也可以使用：

```powershell
npm test
npm run harness
npm start
```

## 可选 OpenAI 增强

复制 `.env.example` 为 `.env` 或直接设置环境变量：

```powershell
$env:OPENAI_API_KEY="sk-..."
$env:AI_RESUME_LLM_MODE="auto"
$env:OPENAI_MODEL="gpt-4.1-mini"
npm.cmd start
```

页面勾选“可选 LLM 增强”后，服务端会调用 OpenAI Responses API。基础分仍由本地确定性算法生成。

## 验证

```powershell
npm.cmd run verify
```

验证包含：

- Node 内置测试：`node --test tests/*.test.mjs`
- HTTP harness：启动本地服务、读取 `samples/`、调用 `POST /api/analyze`、校验响应结构

## API

`POST /api/analyze`

```json
{
  "jdText": "岗位 JD 文本",
  "resumeText": "真实简历文本",
  "useAI": false
}
```

返回：

```json
{
  "mode": "deterministic",
  "score": 82,
  "grade": "高",
  "matchedKeywords": ["python", "数据分析"],
  "missingKeywords": ["rag"],
  "risks": [],
  "questions": [],
  "suggestions": [],
  "optimizedMarkdown": "## 优化版简历...",
  "evidenceNotes": []
}
```

## 产品边界

这个项目帮助求职者把真实经历表达得更清楚、更贴合 JD、更容易被 ATS 解析。它不会承诺通过 AIHR 筛选，也不会建议伪造学历、公司、项目、证书、年限、薪资或量化指标。
