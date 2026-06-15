import { extractJSON, LLMError, type JsonRequest, type LLMProvider } from "./types";

// Local model provider via Ollama (https://ollama.com). No API key needed; just a
// running Ollama server. Passes the JSON schema to Ollama's structured `format`.
// Configure with OLLAMA_HOST (default http://localhost:11434) and OLLAMA_MODEL.
export class OllamaProvider implements LLMProvider {
  readonly id = "ollama";
  readonly label = "Local (Ollama)";

  private host(): string {
    return process.env.OLLAMA_HOST || "http://localhost:11434";
  }

  // Enabled whenever a local model is configured. We can't synchronously probe the
  // server, so availability is opt-in via OLLAMA_MODEL.
  isAvailable(): boolean {
    return !!process.env.OLLAMA_MODEL;
  }

  async generateJSON(req: JsonRequest): Promise<unknown> {
    const model = process.env.OLLAMA_MODEL || "llama3.1";
    try {
      const res = await fetch(`${this.host()}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          format: req.schema, // Ollama accepts a JSON schema here
          options: { num_predict: req.maxTokens ?? 8000 },
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.user },
          ],
        }),
      });
      if (!res.ok) {
        throw new LLMError(`Ollama HTTP ${res.status}: ${await res.text()}`, this.id);
      }
      const data = (await res.json()) as { message?: { content?: string } };
      const text = data.message?.content ?? "";
      if (!text) throw new LLMError("Empty response from Ollama", this.id);
      return extractJSON(text);
    } catch (err) {
      if (err instanceof LLMError) throw err;
      throw new LLMError(
        `Ollama request failed: ${(err as Error).message}`,
        this.id,
        err,
      );
    }
  }
}
