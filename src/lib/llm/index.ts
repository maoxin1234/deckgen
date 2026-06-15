import type { LLMProvider } from "./types";
import { AnthropicProvider } from "./anthropic";
import { OpenAICompatibleProvider } from "./openai";
import { OllamaProvider } from "./ollama";
import { OfflineProvider } from "./offline";
import { VENDORS, customVendor } from "./vendors";

export * from "./types";

// Build the provider list. Order = auto-select priority: Claude → every
// configured OpenAI-compatible vendor → custom gateway → local Ollama → offline.
function buildProviders(): LLMProvider[] {
  const list: LLMProvider[] = [new AnthropicProvider()];
  for (const v of VENDORS) list.push(new OpenAICompatibleProvider(v));
  const custom = customVendor();
  if (custom) list.push(new OpenAICompatibleProvider(custom));
  list.push(new OllamaProvider());
  list.push(new OfflineProvider());
  return list;
}

// Rebuilt per call so it reflects the current env (cheap; just object creation).
function providers(): LLMProvider[] {
  return buildProviders();
}

export interface ProviderInfo {
  id: string;
  label: string;
  available: boolean;
}

export function listProviders(): ProviderInfo[] {
  return providers().map((p) => ({ id: p.id, label: p.label, available: p.isAvailable() }));
}

// Resolve the provider to use. `requested` (from the UI/env) wins if available;
// otherwise fall back to the first available. Offline is always available, so
// there is always at least one.
export function getProvider(requested?: string): LLMProvider {
  const all = providers();
  const want = requested || process.env.LLM_PROVIDER;
  if (want) {
    const match = all.find((p) => p.id === want);
    if (match && match.isAvailable()) return match;
  }
  return all.find((p) => p.isAvailable()) ?? all[all.length - 1];
}
