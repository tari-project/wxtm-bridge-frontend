import { describe, expect, it, vi } from 'vitest'
import type TariL1Signer from '@/clients/tari-l1-signer'
import useAppStore, { fetchFeatures, refreshFeatures, setAppConfig } from './app'
import { setSigner } from './signer'

describe('setAppConfig', () => {
  it('leaves isMainNet false when Universe does not confirm the network', async () => {
    const getNetwork = vi.fn(async () => {
      throw new Error('Universe returned an unknown network')
    })
    setSigner({ getNetwork } as unknown as TariL1Signer)
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await setAppConfig()

    expect(getNetwork).toHaveBeenCalled()
    expect(useAppStore.getState().isMainNet).toBe(false)
    expect(useAppStore.getState().walletConnectProjectId).toBe('')
  })
})

describe('fetchFeatures', () => {
  it('reads mainnet flags from ut.tari.com and keeps only strings', async () => {
    const fetchMock = vi.fn(
      async (_url: string) => new Response(JSON.stringify({ features: ['tari-wrap-coming-soon', 7] })),
    )
    vi.stubGlobal('fetch', fetchMock)

    expect(await fetchFeatures('mainnet')).toEqual(['tari-wrap-coming-soon'])
    expect(fetchMock.mock.calls[0][0]).toBe('https://ut.tari.com/features')
    vi.unstubAllGlobals()
  })

  it('turns every flag off when RWA fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 502 })),
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(await fetchFeatures('esmeralda')).toEqual([])
    vi.unstubAllGlobals()
  })
})

describe('refreshFeatures', () => {
  it('drops a flag that was turned off', async () => {
    useAppStore.setState({ network: 'esmeralda', features: ['tari-wrap-coming-soon'] })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ features: [] }))),
    )
    await refreshFeatures()
    expect(useAppStore.getState().features).toEqual([])
  })
})
