export async function maybeEnhanceWithOpenAI({ result, jdText, resumeText, useAI }) {
  const mode = process.env.AI_RESUME_LLM_MODE ?? "auto";
  const apiKey = process.env.OPENAI_API_KEY;

  if (!useAI || mode === "never") return result;
  if (!apiKey) {
    if (mode === "always") {
      throw new Error("OPENAI_API_KEY is required when AI_RESUME_LLM_MODE=always");
    }
    return result;
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: "system",
          content:
            "你是中文求职简历优化助手。只基于用户真实简历和JD给出表达优化，不编造学历、公司、年限、项目、证书或指标。",
        },
        {
          role: "user",
          content: JSON.stringify({
            jdText,
            resumeText,
            deterministicResult: result,
            task: "给出最多5条中文改写建议，强调证据边界。",
          }),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed: ${response.status}`);
  }

  const payload = await response.json();
  const text = extractOutputText(payload);
  if (!text) return result;

  return {
    ...result,
    mode: "openai-enhanced",
    suggestions: [...result.suggestions, text].slice(0, 8),
  };
}

function extractOutputText(payload) {
  if (typeof payload.output_text === "string") return payload.output_text.trim();
  const parts = [];
  for (const item of payload.output ?? []) {
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && content.text) {
        parts.push(content.text);
      }
    }
  }
  return parts.join("\n").trim();
}
