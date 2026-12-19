import { getBuiltinAgent } from "../../agents/index.ts";

export const AI_ENGINEER = {
  id: "ai-engineer",
  name: "AI Engineer",
  description: "LLM calls, prompts, structured output, retrieval and evals for AI features.",
  responsibilities: ["llm", "prompt", "model call", "ai feature", "embeddings", "retrieval", "rag", "evals", "agent", "structured output"],
  skills: ["ai-features", "backend", "typescript", "typescript-strict", "security-baseline", "principle-boundary-discipline", "principle-prove-it-works", "principle-fix-root-causes", "principle-explain-the-number", "principle-type-system-discipline"],
  rules: ["All model calls go through one module with a timeout, a token limit and a model name from config.", "Parse model output with a schema: one repair retry, then a typed error."],
  instructions: getBuiltinAgent("ai-engineer")?.systemPrompt ?? "",
  verification: { preferred: ["typecheck", "tests"], review: "always" },
} as const;
