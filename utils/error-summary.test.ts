import { describe, expect, it } from 'vitest'
import { ApiError } from '@tari-project/wxtm-bridge-backend-api'
import { HttpRequestError } from 'viem'
import { errorSummary } from './error-summary'

describe('errorSummary', () => {
  it('keeps only the short message of a viem error', () => {
    const error = new HttpRequestError({
      url: 'https://rpc.example/secret-key',
      body: { method: 'eth_call', params: [{ from: '0x1111111111111111111111111111111111111111' }] },
      status: 500,
    })
    expect(error.message).toContain('secret-key')
    expect(errorSummary(error)).toBe('HTTP request failed.')
  })

  it('formats ApiError string/array/missing body messages without leaking request payloads', () => {
    const req = { method: 'POST' as const, url: '/ootle/wrap-token/lookup', body: { clientToken: 'secret-tok' } }
    const arrErr = new ApiError(req, { url: req.url, ok: false, status: 400, statusText: 'Bad Request', body: { message: ['bad a', 'bad b'] } }, 'Bad Request')
    expect(errorSummary(arrErr)).toBe('400 Bad Request: bad a; bad b')
    expect(errorSummary(arrErr)).not.toContain('secret-tok')

    const emptyErr = new ApiError(req, { url: req.url, ok: false, status: 502, statusText: 'Bad Gateway', body: null }, 'Bad Gateway')
    expect(errorSummary(emptyErr)).toBe('502 Bad Gateway')
  })

  it('never throws on null-prototype or unserializable error values', () => {
    const nullProto = Object.create(null) as unknown
    expect(errorSummary(nullProto)).toBe('[unserializable error]')
  })
})
