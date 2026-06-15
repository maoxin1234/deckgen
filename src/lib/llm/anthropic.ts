import Anthropic from "@anthropic-ai/sdk";
import { extractJSON, LLMError, type JsonRequest, type LLMProvider } from "./types";

// Claude provider. Uses the official SDK and structured outputs
// (output_config.format) so the model returns schema-valid JSON directly.
// Defaults to Opus 4.8; override with ANTHROPIC_MODEL.
export class AnthropicProvider implements LLMProvider {
  readonly id = "anthropic";
  readonly label = "Claude (Anthropic)";

  isAvailable(): boolean {
    return !!process.env.ANTHROPIC_API_KEY;
  }

  async generateJSON(req: JsonRequest): Promise<unknown> {
    const client = new Anthropic();
    const model = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";
    const maxTokens = req.maxTokens ?? 8000;

    // Built as a variable so the output_config cast (below) is allowed even if the
    // installed SDK typings predate structured outputs.
    const params = {
      model,
      max_tokens: maxTokens,
      // Cache the (large, reused) system prompt to cut latency/cost across
      // repeated generations.
      system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: req.user }],
      output_config: {
        format: {
          type: "json_schema",
          name: req.schemaName,
          schema: req.schema,
        },
      },
    };

    try {
      const res = await client.messages.create(
        params as unknown as Anthropic.MessageCreateParamsNonStreaming,
      );
      const text = res.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("");
      if (!text) throw new LLMError("Empty response from Claude", this.id);
      return extractJSON(text);
    } catch (err) {
      if (err instanceof LLMError) throw err;
      throw new LLMError(
        `Claude request failed: ${(err as Error).message}`,
        this.id,
        err,
      );
    }
  }
}
