import { useCallback } from 'react'
import { OotleTokensUnwrappedService, TokensUnwrappedService } from '@tari-project/wxtm-bridge-backend-api'
import { AssetConfig } from '@/utils/bridge-route'
import { errorSummary } from '@/utils/error-summary'

const UNSIGNED_DECIMAL_RE = /^\d+$/

export function parseDailyLimitMicro(raw: unknown): bigint | undefined {
  if (typeof raw === 'bigint') {
    return raw >= 0n ? raw : undefined
  }
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw >= 0 ? BigInt(raw) : undefined
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!UNSIGNED_DECIMAL_RE.test(trimmed)) return undefined
    return BigInt(trimmed)
  }
  return undefined
}

// The remaining unwrap limit in micro units, undefined when it can't be read.
export function useFetchDailyLimit(asset: AssetConfig) {
  const { kind, chainId } = asset
  return useCallback(async () => {
    try {
      const limitMicro =
        kind === 'ootle'
          ? await OotleTokensUnwrappedService.getOotleRemainingDailyLimit(chainId)
          : await TokensUnwrappedService.getRemainingDailyLimit()
      return parseDailyLimitMicro(limitMicro)
    } catch (error) {
      console.error('[ TAPPLET-BRIDGE ] Failed to fetch daily limit:', errorSummary(error))
    }
  }, [kind, chainId])
}
