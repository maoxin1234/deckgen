import OpenAI from "openai";
import { extractJSON, LLMError, type JsonRequest, type LLMProvider } from "./types";
import type { VendorConfig } from "./vendors";

type Mode = "schema" | "object" | "none";
type TokenKey = "max_tokens" | "max_completion_tokens";

// One provider class for every OpenAI-compatible vendor (OpenAI, Gemini,
// DeepSeek, Kimi, GLM, Qwen, Mistral, Groq, OpenRouter, custom gateways…).
// Behaviour is driven entirely by the VendorConfig, with graceful fallbacks for
// the two things vendors disagree on: JSON mode and the token-limit param name.
export class OpenAICompatibleProvider implements LLMProvider {
  readonly id: string;
  readonly label: string;
  constructor(private readonly cfg: VendorConfig) {
    this.id = cfg.id;
    this.label = cfg.label;
  }

  isAvailable(): boolean {
    return !!process.env[this.cfg.keyEnv];
  }

  private baseUrl(): string {
    return (this.cfg.baseUrlEnv && process.env[this.cfg.baseUrlEnv]) || this.cfg.baseUrl;
  }
  private model(): string {
    return process.env[this.cfg.modelEnv] || this.cfg.defaultModel;
  }

  async generateJSON(req: JsonRequest): Promise<unknown> {
    const client = new OpenAI({ apiKey: process.env[this.cfg.keyEnv], baseURL: this.baseUrl() });
    const model = this.model();
    const messages = [
      { role: "system" as const, content: req.system },
      { role: "user" as const, content: req.user },
    ];

    // Richest JSON mode first, degrade gracefully: json_schema → json_object → plain.
    const modes: Mode[] = this.cfg.jsonMode === "schema" ? ["schema", "object", "none"] : ["object", "none"];
    let tokenKey: TokenKey = "max_tokens";
    let lastErr: unknown;

    for (let i = 0; i < modes.length; ) {
      const mode = modes[i];
      const params: Record<string, unknown> = {
        model,
        messages,
        [tokenKey]: req.maxTokens ?? 8000,
        ...formatFor(mode, req),
      };
      try {
        const res = await client.chat.completions.create(
          params as unknown as OpenAI.ChatCompletionCreateParamsNonStreaming,
        );
        const text = res.choices[0]?.message?.content ?? "";
        if (!text) throw new LLMError(`Empty response from ${this.label}`, this.id);
        return extractJSON(text);
      } catch (err) {
        lastErr = err;
        if (err instanceof LLMError) throw err;
        // Newer models renamed max_tokens → max_completion_tokens: retry same mode.
        if (tokenKey === "max_tokens" && isTokenParamError(err)) {
          tokenKey = "max_completion_tokens";
          continue;
        }
        // Vendor rejected response_format: drop to a simpler mode.
        if (isUnsupportedFormatError(err)) {
          i++;
          continue;
        }
        break;
      }
    }
    throw new LLMError(
      `${this.label} request failed: ${(lastErr as Error)?.message ?? "unknown error"}`,
      this.id,
      lastErr,
    );
  }
}

function formatFor(mode: Mode, req: JsonRequest): Record<string, unknown> {
  if (mode === "schema") {
    return {
      response_format: {
        type: "json_schema",
        json_schema: { name: req.schemaName, strict: false, schema: req.schema },
      },
    };
  }
  if (mode === "object") return { response_format: { type: "json_object" } };
  return {};
}

function isUnsupportedFormatError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  const msg = ((err as Error)?.message ?? "").toLowerCase();
  return (
    status === 400 &&
    (msg.includes("response_format") ||
      msg.includes("json_schema") ||
      msg.includes("json_object") ||
      msg.includes("not supported") ||
      msg.includes("unsupported"))
  );
}

function isTokenParamError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  const msg = ((err as Error)?.message ?? "").toLowerCase();
  return status === 400 && msg.includes("max_tokens") && msg.includes("max_completion_tokens");
}
