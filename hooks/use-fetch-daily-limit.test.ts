import { describe, expect, it } from 'vitest'
import { parseDailyLimitMicro } from './use-fetch-daily-limit'

describe('parseDailyLimitMicro', () => {
  it('parses non-negative base-10 strings, safe numbers, and bigints', () => {
    expect(parseDailyLimitMicro('0')).toBe(0n)
    expect(parseDailyLimitMicro(' 500000000000 ')).toBe(500_000_000_000n)
    expect(parseDailyLimitMicro(1234)).toBe(1234n)
    expect(parseDailyLimitMicro(42n)).toBe(42n)
  })

  it('returns undefined for empty, negative, hex, float, or invalid responses instead of coercing to 0n', () => {
    expect(parseDailyLimitMicro('')).toBeUndefined()
    expect(parseDailyLimitMicro('   ')).toBeUndefined()
    expect(parseDailyLimitMicro('-1')).toBeUndefined()
    expect(parseDailyLimitMicro('0x10')).toBeUndefined()
    expect(parseDailyLimitMicro(-5n)).toBeUndefined()
    expect(parseDailyLimitMicro(1.5)).toBeUndefined()
    expect(parseDailyLimitMicro(Number.MAX_SAFE_INTEGER + 1)).toBeUndefined()
    expect(parseDailyLimitMicro(null)).toBeUndefined()
    expect(parseDailyLimitMicro(undefined)).toBeUndefined()
  })
})
