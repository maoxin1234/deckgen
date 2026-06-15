// A minimal provider interface: each provider knows how to take a system prompt +
// user prompt + a JSON schema and return parsed JSON. The deck/outline layers
// validate the result with zod, so providers only need to return "some object".

export interface JsonRequest {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  schemaName: string;
  maxTokens?: number;
}

export interface LLMProvider {
  readonly id: string;
  readonly label: string;
  // Whether this provider is usable in the current environment (keys present, etc).
  isAvailable(): boolean;
  // Generate and return a parsed JSON object. Throws on hard failure.
  generateJSON(req: JsonRequest): Promise<unknown>;
}

export class LLMError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "LLMError";
  }
}

// Pull the first balanced JSON object/array out of a string. LLMs sometimes wrap
// JSON in prose or ```json fences despite instructions; this recovers it.
export function extractJSON(text: string): unknown {
  const trimmed = text.trim();
  // Strip code fences if present.
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    // Fall back to scanning for the first {...} or [...] block.
    const start = candidate.search(/[[{]/);
    if (start === -1) throw new SyntaxError("No JSON found in model output");
    const open = candidate[start];
    const close = open === "{" ? "}" : "]";
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = start; i < candidate.length; i++) {
      const ch = candidate[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === open) depth++;
      else if (ch === close) {
        depth--;
        if (depth === 0) {
          return JSON.parse(candidate.slice(start, i + 1));
        }
      }
    }
    throw new SyntaxError("Unbalanced JSON in model output");
  }
}
