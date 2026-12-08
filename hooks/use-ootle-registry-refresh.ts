import { useEffect } from 'react'
import { loadOotleAccount, refreshOotleRegistry, useTariAccountStore } from '@/store/account'
import { useBridgeStore } from '@/store/bridge'
import { errorSummary } from '@/utils/error-summary'

export const OOTLE_REGISTRY_REFRESH_MS = 60_000
export const OOTLE_ACCOUNT_RETRY_MS = 5_000

// Keeps the Ootle chain list current while the tapplet stays open: on an interval and whenever the
// tapplet regains focus or becomes visible. While Universe's L2 wallet is locked, also retries its
// account on those triggers and more often, so unlocking it enables TARI without a reload.
export const useOotleRegistryRefresh = () => {
  const loaded = useTariAccountStore((s) => !!s.ootleAccount)
  const waitingForAccount = useBridgeStore((s) => s.ootleUnavailable)

  useEffect(() => {
    if (!loaded && !waitingForAccount) return
    const refresh = () => {
      refreshOotleRegistry().catch((error) =>
        console.error('[ TAPPLET-BRIDGE ] Could not refresh the Ootle chain registry: ', errorSummary(error)),
      )
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const interval = setInterval(refresh, OOTLE_REGISTRY_REFRESH_MS)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [loaded, waitingForAccount])

  useEffect(() => {
    if (!waitingForAccount) return
    const retry = () => {
      loadOotleAccount().catch((error) =>
        console.error('[ TAPPLET-BRIDGE ] Could not load the Ootle account: ', errorSummary(error)),
      )
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') retry()
    }
    const interval = setInterval(retry, OOTLE_ACCOUNT_RETRY_MS)
    window.addEventListener('focus', retry)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', retry)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [waitingForAccount])
}
