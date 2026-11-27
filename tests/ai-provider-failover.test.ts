import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  generateWithProviderFailover,
  isProviderFailoverError,
  getStructuredOutputModelChain,
} from '@/lib/ai-model-compatibility'

/**
 * The selection-time chain picks the first configured provider and stops —
 * correct for preference, fatal when that provider is up but out of credit.
 * These tests pin the runtime failover behavior: provider-state errors
 * (billing, auth, rate limit, server) try the next provider; prompt/schema
 * errors and aborts do not.
 */

const apiError = (statusCode: number) => {
  const err = new Error(`provider error ${statusCode}`) as Error & { statusCode: number }
  err.name = 'AI_APICallError'
  err.statusCode = statusCode
  return err
}

describe('isProviderFailoverError', () => {
  it('fails over on billing, auth, rate-limit and server errors', () => {
    for (const status of [401, 402, 403, 429, 500, 502, 503]) {
      expect(isProviderFailoverError(apiError(status))).toBe(true)
    }
  })

  it('does not fail over on client errors that would fail everywhere', () => {
    expect(isProviderFailoverError(apiError(400))).toBe(false)
    expect(isProviderFailoverError(apiError(422))).toBe(false)
  })

  it('does not fail over on caller aborts', () => {
    const err = new Error('aborted')
    err.name = 'AbortError'
    expect(isProviderFailoverError(err)).toBe(false)
  })
})

describe('generateWithProviderFailover', () => {
  const savedEnv: Record<string, string | undefined> = {}

  beforeEach(() => {
    // Configure exactly two providers so the chain is deterministic.
    for (const key of ['SANDBASE_API_KEY', 'FAL_API_KEY', 'FEATHERLESS_API_KEY', 'VENICE_API_KEY', 'GOOGLE_API_KEY']) {
      savedEnv[key] = process.env[key]
      delete process.env[key]
    }
    process.env.SANDBASE_API_KEY = 'test-sandbase-key'
    process.env.FAL_API_KEY = 'test-fal-key'
  })

  afterEach(() => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })

  it('orders the chain by priority and only includes configured providers', () => {
    const chain = getStructuredOutputModelChain()
    expect(chain.map((c) => c.provider)).toEqual(['sandbase', 'fal'])
  })

  it('returns the first provider result without failover when it succeeds', async () => {
    let calls = 0
    const result = await generateWithProviderFailover(undefined, async () => {
      calls++
      return 'first-ok'
    })
    expect(result).toBe('first-ok')
    expect(calls).toBe(1)
  })

  it('fails over to the next provider on a 402 credit error', async () => {
    const providers: string[] = []
    const result = await generateWithProviderFailover(undefined, async (model) => {
      // Distinguish providers by their model object identity order
      providers.push(String((model as { modelId?: string }).modelId ?? 'unknown'))
      if (providers.length === 1) throw apiError(402)
      return 'second-ok'
    })
    expect(result).toBe('second-ok')
    expect(providers.length).toBe(2)
  })

  it('does not fail over on a 400 schema-style error', async () => {
    let calls = 0
    await expect(
      generateWithProviderFailover(undefined, async () => {
        calls++
        throw apiError(400)
      }),
    ).rejects.toThrow('provider error 400')
    expect(calls).toBe(1)
  })

  it('rethrows the last error when every provider fails', async () => {
    let calls = 0
    await expect(
      generateWithProviderFailover(undefined, async () => {
        calls++
        throw apiError(402)
      }),
    ).rejects.toThrow('provider error 402')
    expect(calls).toBe(2) // sandbase, then fal — then the chain is exhausted
  })
})
