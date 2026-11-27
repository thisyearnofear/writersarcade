import { google } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { anthropic } from '@ai-sdk/anthropic';
import type { UserAIPreferences } from '@/lib/user-ai-preferences.service';
import type { LanguageModel } from 'ai';
import { logger } from '@/lib/config';
import {
  getCompatibleFalModel,
  hasFalConfiguration,
  FAL_DEFAULT_MODEL,
} from '@/lib/fal-provider';
import {
  getCompatibleSandbaseModel,
  hasSandbaseConfiguration,
  SANDBASE_DEFAULT_MODEL,
} from '@/lib/sandbase-provider';

// Define a consistent interface for all AI models
export type CompatibleLanguageModel = LanguageModel;

// Create a compatibility wrapper for Google models to match other providers
export function getCompatibleGoogleModel(modelName: string, apiKey?: string): CompatibleLanguageModel {
  const resolvedApiKey = apiKey || process.env.GOOGLE_API_KEY;

  if (!resolvedApiKey) {
    throw new Error('Google API key is required');
  }

  // In @ai-sdk/google v3.x, API key is set via environment variable
  // Set it temporarily for this model creation
  const originalApiKey = process.env.GOOGLE_API_KEY;
  if (apiKey && apiKey !== originalApiKey) {
    process.env.GOOGLE_API_KEY = apiKey;
  }

  const model = google(modelName) as unknown as CompatibleLanguageModel;

  // Restore original API key if we changed it
  if (originalApiKey && apiKey !== originalApiKey) {
    process.env.GOOGLE_API_KEY = originalApiKey;
  }

  return model;
}

// Featherless — OpenAI-compatible HF inference, replaces the OpenAI provider.
// OpenAI model ids don't exist there, so gpt-* names map to the default.
export const FEATHERLESS_MODEL = process.env.FEATHERLESS_MODEL || 'meta-llama/Meta-Llama-3.1-70B-Instruct';

export function getCompatibleFeatherlessModel(modelName: string): CompatibleLanguageModel {
  const apiKey = process.env.FEATHERLESS_API_KEY;
  if (!apiKey) throw new Error('Featherless API key is required');
  const provider = createOpenAI({
    apiKey,
    baseURL: 'https://api.featherless.ai/v1',
  });
  const effective = modelName.startsWith('gpt') || modelName.startsWith('o') ? FEATHERLESS_MODEL : modelName;
  return provider.chat(effective) as unknown as CompatibleLanguageModel;
}

export function hasVeniceConfiguration(): boolean {
  return !!process.env.VENICE_API_KEY;
}

export function hasGeminiConfiguration(userPreferences?: UserAIPreferences): boolean {
  return !!(
    userPreferences?.geminiEnabled &&
    (process.env.GOOGLE_API_KEY || userPreferences?.googleApiKey)
  );
}

// Venice model that supports function calling / tools for generateObject
export const VENICE_DEFAULT_MODEL = 'llama-3.3-70b';

// Venice model that supports `response_format` (JSON mode) — required for
// `generateObject`. `llama-3.3-70b` does NOT support it (Venice returns 400
// "response_format is not supported by this model"). Verified against
// GET /api/v1/models `supportsResponseSchema` + live generateObject calls.
export const VENICE_STRUCTURED_MODEL = 'gemini-3-8-flash';

export function getCompatibleVeniceModel(modelName?: string): CompatibleLanguageModel {
  const veniceApiKey = process.env.VENICE_API_KEY;

  if (!veniceApiKey) {
    throw new Error('Venice API key is required');
  }

  const veniceProvider = createOpenAI({
    apiKey: veniceApiKey,
    baseURL: 'https://api.venice.ai/api/v1',
  });

  // Use a model that supports tools/function calling (required for generateObject)
  const effectiveModel = modelName || VENICE_DEFAULT_MODEL;
  return veniceProvider.chat(effectiveModel) as unknown as CompatibleLanguageModel;
}

export function getCompatibleAnthropicModel(modelName: string): CompatibleLanguageModel {
  return anthropic(modelName) as unknown as CompatibleLanguageModel;
}

// Check if Featherless is likely to work (has API key configured)
export function hasFeatherlessConfiguration(): boolean {
  return !!process.env.FEATHERLESS_API_KEY;
}

// Consolidate AI model providers with compatibility
// Priority: Venice (if configured) -> Gemini (if enabled) -> OpenAI
// IMPORTANT: Always prefer Venice when available to avoid OpenAI quota issues
export function getModel(modelName: string, userPreferences?: UserAIPreferences): CompatibleLanguageModel {
  // If no model specified, use default priority: sandbase -> fal -> Venice -> Gemini -> OpenAI
  if (!modelName) {
    if (hasSandbaseConfiguration()) {
      return getCompatibleSandbaseModel(SANDBASE_DEFAULT_MODEL);
    }
    if (hasFalConfiguration()) {
      return getCompatibleFalModel(FAL_DEFAULT_MODEL);
    }
    if (hasVeniceConfiguration()) {
      return getCompatibleVeniceModel(VENICE_DEFAULT_MODEL);
    }
    if (hasGeminiConfiguration(userPreferences)) {
      const apiKey = userPreferences?.googleApiKey || process.env.GOOGLE_API_KEY;
      if (apiKey) {
        return getCompatibleGoogleModel('gemini-2.0-flash', apiKey);
      }
    }
    return getCompatibleFeatherlessModel(FEATHERLESS_MODEL);
  }

  // Route Venice/Llama models to Venice
  if (modelName.startsWith('venice') || modelName.startsWith('llama')) {
    return getCompatibleVeniceModel(modelName);
  }

  // Check if user has Gemini enabled and provided API key
  if (modelName.startsWith('gemini')) {
    if (hasGeminiConfiguration(userPreferences)) {
      const apiKey = userPreferences?.googleApiKey || process.env.GOOGLE_API_KEY;
      if (apiKey) {
        return getCompatibleGoogleModel(modelName, apiKey);
      }
    }
    // Gemini requested but not configured - fall back to Venice if available
    if (hasVeniceConfiguration()) {
      logger.info(`Gemini not configured, falling back to Venice for model: ${modelName}`);
      return getCompatibleVeniceModel(VENICE_DEFAULT_MODEL);
    }
  }

  // GPT models - but prefer Venice if configured to avoid quota issues
  if (modelName.startsWith('gpt')) {
    // If Venice is available, use it instead of OpenAI to avoid quota issues
    if (hasVeniceConfiguration()) {
      logger.info(`Using Venice instead of OpenAI (${modelName}) to avoid quota issues`);
      return getCompatibleVeniceModel(VENICE_DEFAULT_MODEL);
    }
    return getCompatibleFeatherlessModel(modelName);
  }

  if (modelName.startsWith('claude')) {
    return getCompatibleAnthropicModel(modelName);
  }

  // Default fallback - sandbase first (the funded priority route), then fal.
  if (hasSandbaseConfiguration()) {
    return getCompatibleSandbaseModel(modelName);
  }
  if (hasFalConfiguration()) {
    return getCompatibleFalModel(modelName);
  }
  if (hasVeniceConfiguration()) {
    return getCompatibleVeniceModel(VENICE_DEFAULT_MODEL);
  }
  return getCompatibleFeatherlessModel(FEATHERLESS_MODEL);
}

/**
 * Resolve a model guaranteed to support structured output (JSON mode / response_format).
 *
 * IMPORTANT: Venice's default `llama-3.3-70b` supports TOOL CALLING but NOT
 * `response_format` (JSON mode), so `generateObject` / `Output.object` fail against it.
 * This helper therefore prefers OpenAI / Gemini (both support structured output) and
 * only falls back to Venice when no other provider is configured. Use this for any
 * agentic structured-output call (story plan, critique), NOT for tool-calling loops.
 */
export function getStructuredOutputModel(userPreferences?: UserAIPreferences): CompatibleLanguageModel {
  // Prefer a JSON-mode-capable provider over Venice.
  // SandBase first — it is the funded priority route and its openai/* and
  // google/* models enforce response_format strictly.
  if (hasSandbaseConfiguration()) {
    return getCompatibleSandbaseModel(SANDBASE_DEFAULT_MODEL);
  }
  // fal comes next: it supports strict JSON-schema structured output
  // (Anthropic under the hood).
  if (hasFalConfiguration()) {
    return getCompatibleFalModel(FAL_DEFAULT_MODEL);
  }
  if (hasGeminiConfiguration(userPreferences)) {
    const apiKey = userPreferences?.googleApiKey || process.env.GOOGLE_API_KEY;
    if (apiKey) {
      return getCompatibleGoogleModel('gemini-2.0-flash', apiKey);
    }
  }
  if (hasFeatherlessConfiguration()) {
    return getCompatibleFeatherlessModel(FEATHERLESS_MODEL);
  }
  // No structured-output-capable external provider configured → Venice model
  // that supports response_format (llama-3.3-70b does NOT).
  if (hasVeniceConfiguration()) {
    return getCompatibleVeniceModel(VENICE_STRUCTURED_MODEL);
  }
  return getCompatibleFeatherlessModel(FEATHERLESS_MODEL);
}

export interface StructuredOutputCandidate {
  provider: string
  model: CompatibleLanguageModel
}

/**
 * Every configured structured-output provider, in priority order. The
 * selection-time chain in `getStructuredOutputModel` picks the first
 * configured provider and stops — correct for preference, useless when that
 * provider is up but out of credit (402) or erroring. Callers that cannot
 * afford to die on one provider's billing state iterate this chain instead,
 * failing over at runtime. Order mirrors `getStructuredOutputModel`.
 */
export function getStructuredOutputModelChain(userPreferences?: UserAIPreferences): StructuredOutputCandidate[] {
  const chain: StructuredOutputCandidate[] = []
  if (hasSandbaseConfiguration()) {
    chain.push({ provider: 'sandbase', model: getCompatibleSandbaseModel(SANDBASE_DEFAULT_MODEL) })
  }
  if (hasFalConfiguration()) {
    chain.push({ provider: 'fal', model: getCompatibleFalModel(FAL_DEFAULT_MODEL) })
  }
  if (hasGeminiConfiguration(userPreferences)) {
    const apiKey = userPreferences?.googleApiKey || process.env.GOOGLE_API_KEY
    if (apiKey) {
      chain.push({ provider: 'gemini', model: getCompatibleGoogleModel('gemini-2.0-flash', apiKey) })
    }
  }
  if (hasFeatherlessConfiguration()) {
    chain.push({ provider: 'featherless', model: getCompatibleFeatherlessModel(FEATHERLESS_MODEL) })
  }
  if (hasVeniceConfiguration()) {
    chain.push({ provider: 'venice', model: getCompatibleVeniceModel(VENICE_STRUCTURED_MODEL) })
  }
  if (chain.length === 0) {
    chain.push({ provider: 'featherless', model: getCompatibleFeatherlessModel(FEATHERLESS_MODEL) })
  }
  return chain
}

/**
 * Is this error worth trying the next provider for? Credit exhaustion (402),
 * auth failure at the provider level (401/403), rate limits (429) and server
 * errors (5xx) are all provider-state problems a sibling provider doesn't
 * share. Schema/validation failures and caller aborts are not — they would
 * fail identically everywhere, or the caller asked us to stop.
 */
export function isProviderFailoverError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  if ((error as { name?: string }).name === 'AbortError') return false
  const status = (error as { statusCode?: number; status?: number }).statusCode
    ?? (error as { status?: number }).status
  if (typeof status !== 'number') {
    // Network-level failures (no HTTP status at all) are worth failing over.
    return (error as { name?: string }).name === 'AI_APICallError'
  }
  return status === 401 || status === 402 || status === 403 || status === 429 || status >= 500
}

/**
 * Run a structured-output generation against every configured provider in
 * priority order, failing over at runtime when a provider is down for
 * billing/auth/server reasons. The selection-time priority chain alone cannot
 * help here: it picks sandbase because the key exists, and a 402 from a key
 * that exists but has no credit kills the request even when other providers
 * sit configured and idle. Schema-validation failures and caller aborts are
 * not failover-worthy — they would fail identically on every provider, so the
 * first error is rethrown.
 */
export async function generateWithProviderFailover<T>(
  userPreferences: UserAIPreferences | undefined,
  run: (model: CompatibleLanguageModel) => Promise<T>,
): Promise<T> {
  const chain = getStructuredOutputModelChain(userPreferences)
  let lastError: unknown
  for (let i = 0; i < chain.length; i++) {
    const candidate = chain[i]
    try {
      return await run(candidate.model)
    } catch (error) {
      lastError = error
      const hasNext = i < chain.length - 1
      if (!hasNext || !isProviderFailoverError(error)) throw error
      logger.warn(
        `[ai-failover] provider '${candidate.provider}' failed (${error instanceof Error ? error.message.slice(0, 120) : 'unknown'}) — failing over to '${chain[i + 1].provider}'`,
      )
    }
  }
  throw lastError
}

/**
 * Resolve a model for `generateObject` calls.
 *
 * Unlike `getModel`, this never routes to Venice when the request needs
 * `response_format`/JSON mode — Venice models reject it with a 400
 * ("response_format is not supported by this model"). Explicit JSON-capable
 * provider requests (gpt-*, gemini-*, claude-*) are honored directly, without
 * the Venice redirect `getModel` applies to gpt-*.
 */
export function getJsonCapableModel(modelName: string, userPreferences?: UserAIPreferences): CompatibleLanguageModel {
  if (modelName.startsWith('claude')) {
    return getCompatibleAnthropicModel(modelName);
  }
  if (modelName.startsWith('gemini')) {
    const apiKey = userPreferences?.googleApiKey || process.env.GOOGLE_API_KEY;
    if (apiKey) {
      return getCompatibleGoogleModel(modelName, apiKey);
    }
    // Not configured — fall through to the structured-output default.
  }
  // SandBase is the funded priority route; its openai/* and google/* models
  // enforce response_format strictly (anthropic/* ids are redirected inside
  // resolveSandbaseModel because they ignore it).
  if (hasSandbaseConfiguration()) {
    return getCompatibleSandbaseModel(modelName || SANDBASE_DEFAULT_MODEL);
  }
  // fal serves JSON-schema structured output for every upstream model, so any
  // named model routes through it rather than the un-funded Featherless route.
  if (hasFalConfiguration()) {
    return getCompatibleFalModel(modelName || FAL_DEFAULT_MODEL);
  }
  if (modelName.startsWith('gpt') && hasFeatherlessConfiguration()) {
    return getCompatibleFeatherlessModel(modelName);
  }
  return getStructuredOutputModel(userPreferences);
}