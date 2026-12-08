import { create } from 'zustand'
import useTariSigner from './signer'
import { EthereumNodesService, OpenAPI, PublicEthereumNodeRespDTO } from '@tari-project/wxtm-bridge-backend-api'
import i18next, { changeLanguage } from 'i18next'
import { parseTheme, Theme } from '@/types/app'
import { errorSummary } from '@/utils/error-summary'
import { config } from '@/config'

const ETHEREUM_NODES_FETCH_TIMEOUT_MS = 5000
const FEATURES_FETCH_TIMEOUT_MS = 5000

// RWA feature flag: show the "TARI to wTARI isn't live yet" notice. Only a notice; the bridge's limits gate wraps.
export const TARI_WRAP_COMING_SOON = 'tari-wrap-coming-soon'

interface State {
  language: string
  walletConnectProjectId: string
  bridgeAPI: string
  theme: Theme
  hideWalletBalance: boolean
  isMainNet: boolean
  // Universe network name from getNetwork(), e.g. 'mainnet' or 'esmeralda'
  network: string
  ethereumNodes: PublicEthereumNodeRespDTO[]
  // Enabled RWA feature flags; empty until loaded or when RWA can't be reached.
  features: string[]
}

type AppStoreState = State

const initialState: State = {
  language: 'en',
  walletConnectProjectId: '',
  bridgeAPI: '',
  theme: 'light',
  hideWalletBalance: false,
  // Stays false unless Universe confirms mainnet.
  isMainNet: false,
  network: '',
  ethereumNodes: [],
  features: [],
}

// Fetch the backend-served public RPC nodes. Times out and falls back to an
// empty list so a slow/unreachable backend never blocks app startup; viem's
// default transports are used for any chain without configured nodes.
const fetchEthereumNodes = async (): Promise<PublicEthereumNodeRespDTO[]> => {
  const request = EthereumNodesService.getPublicNodes()
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      if (typeof request.cancel === 'function') {
        request.cancel()
      }
      reject(new Error('Timed out fetching public ethereum nodes'))
    }, ETHEREUM_NODES_FETCH_TIMEOUT_MS)
  })

  try {
    const nodes = await Promise.race([request, timeout])
    console.info(`[ TAPPLET-BRIDGE ] loaded public ethereum nodes for ${nodes.length} chains`)
    return nodes
  } catch (error) {
    console.error('[ TAPPLET-BRIDGE ] failed to fetch public ethereum nodes ', errorSummary(error))
    return []
  } finally {
    clearTimeout(timeoutId)
  }
}

// The public RWA flag list. Any failure leaves the flags off, which only hides notices.
export const fetchFeatures = async (network: string): Promise<string[]> => {
  try {
    const res = await fetch(`${config.RWA_API_URL(network)}/features`, {
      signal: AbortSignal.timeout(FEATURES_FETCH_TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { features } = (await res.json()) as { features?: unknown }
    return Array.isArray(features) ? features.filter((f): f is string => typeof f === 'string') : []
  } catch (error) {
    console.error('[ TAPPLET-BRIDGE ] failed to fetch feature flags ', errorSummary(error))
    return []
  }
}

const useAppStore = create<AppStoreState>()(() => ({
  ...initialState,
}))

// Flags are re-read on this interval while the bridge is open, so turning one off drops its notice.
export const FEATURES_REFRESH_MS = 5 * 60 * 1000

export const refreshFeatures = async (network = useAppStore.getState().network) => {
  if (!network) return
  const features = await fetchFeatures(network)
  useAppStore.setState({ features })
}

export const setAppConfig = async () => {
  const signer = useTariSigner.getState().signer

  try {
    if (!signer) {
      console.error('[ TAPPLET-BRIDGE ] signer undefined')
      return
    }

    // The dev server has no Universe to ask.
    const network =
      process.env.NODE_ENV === 'development' ? (process.env.NEXT_PUBLIC_TARI_NETWORK ?? '') : await signer.getNetwork()
    const isMainNet = network === 'mainnet'
    if (network) void refreshFeatures(network)

    const envs =
      process.env.NODE_ENV === 'development'
        ? [process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID, process.env.NEXT_PUBLIC_BACKEND_API_URL]
        : await signer.getBridgeEnvs()

    const walletConnectProjectId = envs?.[0] ?? ''
    const bridgeAPI = envs?.[1] ?? ''

    // set OpenAPI configuration before fetching the public ethereum nodes
    OpenAPI.BASE = bridgeAPI

    // Fetch nodes before exposing walletConnectProjectId: setting it triggers the
    // wagmi config build in Providers, which reads ethereumNodes from this store.
    const ethereumNodes = await fetchEthereumNodes()
    useAppStore.setState({ walletConnectProjectId, bridgeAPI, isMainNet, network, ethereumNodes })

    // Imported here: i18initializer reads this store when it loads, so a static import would be circular.
    const { resolveI18nLanguage } = await import('@/app/i18initializer')
    const appLanguage = resolveI18nLanguage(await signer.getAppLanguage())
    if (appLanguage) await setLanguage(appLanguage)

    return walletConnectProjectId
  } catch (error) {
    console.error('[ TAPPLET-BRIDGE ] error setting the Bridge app config ', errorSummary(error))
  }
}

export const setLanguage = async (languageCode: string) => {
  try {
    if (i18next.language !== languageCode) {
      useAppStore.setState({
        language: languageCode,
      })
      console.info(`Changing current language ${i18next.language} to ${languageCode}`)
      await changeLanguage(languageCode)
    }
  } catch (e) {
    console.error('Could not set language:', errorSummary(e))
  }
}

export const setTheme = (theme: string) => {
  const parsedTheme = parseTheme(theme)
  console.info(`Changing theme to ${parsedTheme}`)
  useAppStore.setState({
    theme: parsedTheme,
  })
}

export default useAppStore
