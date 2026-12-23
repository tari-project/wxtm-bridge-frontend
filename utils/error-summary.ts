import { ApiError } from '@tari-project/wxtm-bridge-backend-api'
import { BaseError } from 'viem'

function formatApiBodyMessage(body: unknown): string {
  if (!body || typeof body !== 'object') return ''
  const raw = (body as { message?: unknown }).message
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string').join('; ')
  }
  return ''
}

// A log-safe description: an ApiError carries the request body, which can hold the Ootle clientToken;
// a viem error's message adds the RPC URL, request body and call arguments to its shortMessage.
export function errorSummary(error: unknown): string {
  if (error instanceof ApiError) {
    const detail = formatApiBodyMessage(error.body)
    return detail ? `${error.status} ${error.message}: ${detail}` : `${error.status} ${error.message}`
  }
  if (error instanceof BaseError) {
    return error.shortMessage
  }
  if (error instanceof Error) {
    return error.message
  }
  try {
    return String(error)
  } catch {
    return '[unserializable error]'
  }
}
