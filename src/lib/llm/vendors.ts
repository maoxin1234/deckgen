// Registry of OpenAI-compatible model vendors. Almost every major provider now
// exposes an OpenAI-compatible /chat/completions endpoint, so one client covers
// them all — we just vary base URL, key env var, and default model. Each vendor
// is enabled automatically when its API key env var is present.

export interface VendorConfig {
  id: string;
  label: string;
  keyEnv: string; // env var holding the API key
  baseUrlEnv?: string; // optional env override for base URL
  baseUrl: string; // default base URL
  modelEnv: string; // env var to override the model
  defaultModel: string;
  // "schema": send response_format json_schema (OpenAI, Gemini).
  // "object": send response_format json_object (broadest support).
  jsonMode: "schema" | "object";
}

export const VENDORS: VendorConfig[] = [
  {
    id: "openai",
    label: "OpenAI (GPT)",
    keyEnv: "OPENAI_API_KEY",
    baseUrlEnv: "OPENAI_BASE_URL",
    baseUrl: "https://api.openai.com/v1",
    modelEnv: "OPENAI_MODEL",
    defaultModel: "gpt-4o-mini",
    jsonMode: "schema",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    keyEnv: "GEMINI_API_KEY",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    modelEnv: "GEMINI_MODEL",
    defaultModel: "gemini-2.0-flash",
    jsonMode: "schema",
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    keyEnv: "DEEPSEEK_API_KEY",
    baseUrl: "https://api.deepseek.com",
    modelEnv: "DEEPSEEK_MODEL",
    defaultModel: "deepseek-chat",
    jsonMode: "object",
  },
  {
    id: "moonshot",
    label: "Moonshot (Kimi)",
    keyEnv: "MOONSHOT_API_KEY",
    baseUrl: "https://api.moonshot.cn/v1",
    modelEnv: "MOONSHOT_MODEL",
    defaultModel: "moonshot-v1-8k",
    jsonMode: "object",
  },
  {
    id: "zhipu",
    label: "Zhipu (GLM)",
    keyEnv: "ZHIPU_API_KEY",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    modelEnv: "ZHIPU_MODEL",
    defaultModel: "glm-4-flash",
    jsonMode: "object",
  },
  {
    id: "qwen",
    label: "Qwen (DashScope)",
    keyEnv: "DASHSCOPE_API_KEY",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    modelEnv: "QWEN_MODEL",
    defaultModel: "qwen-plus",
    jsonMode: "object",
  },
  {
    id: "mistral",
    label: "Mistral",
    keyEnv: "MISTRAL_API_KEY",
    baseUrl: "https://api.mistral.ai/v1",
    modelEnv: "MISTRAL_MODEL",
    defaultModel: "mistral-large-latest",
    jsonMode: "object",
  },
  {
    id: "groq",
    label: "Groq",
    keyEnv: "GROQ_API_KEY",
    baseUrl: "https://api.groq.com/openai/v1",
    modelEnv: "GROQ_MODEL",
    defaultModel: "llama-3.3-70b-versatile",
    jsonMode: "object",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    keyEnv: "OPENROUTER_API_KEY",
    baseUrl: "https://openrouter.ai/api/v1",
    modelEnv: "OPENROUTER_MODEL",
    defaultModel: "openai/gpt-4o-mini",
    jsonMode: "object",
  },
];

// A fully custom OpenAI-compatible endpoint configured purely via env. Enabled
// when CUSTOM_LLM_BASE_URL + CUSTOM_LLM_API_KEY are set. Lets users point at any
// gateway/self-hosted vLLM/LM Studio/etc. without code changes.
export function customVendor(): VendorConfig | null {
  if (!process.env.CUSTOM_LLM_BASE_URL || !process.env.CUSTOM_LLM_API_KEY) return null;
  return {
    id: "custom",
    label: process.env.CUSTOM_LLM_LABEL || "Custom (OpenAI-compatible)",
    keyEnv: "CUSTOM_LLM_API_KEY",
    baseUrlEnv: "CUSTOM_LLM_BASE_URL",
    baseUrl: process.env.CUSTOM_LLM_BASE_URL,
    modelEnv: "CUSTOM_LLM_MODEL",
    defaultModel: process.env.CUSTOM_LLM_MODEL || "default",
    jsonMode: (process.env.CUSTOM_LLM_JSON_MODE as "schema" | "object") || "object",
  };
}
