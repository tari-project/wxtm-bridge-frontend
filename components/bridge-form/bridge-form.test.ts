import { beforeEach, describe, expect, it, vi } from 'vitest'
import { baseSepolia } from 'viem/chains'
import type { BridgeTxDetails } from '@/clients/tari-l1-signer'
import type { AssetConfig } from '@/utils/bridge-route'
import { useTariAccountStore } from '@/store/account'
import { setBridgeError, useBridgeStore } from '@/store/bridge'
import { useModalStore } from '@/store/modal'
import { getMaxBridgeAmount, isContinueDisabled, retryStoredOotleWrap } from './bridge-form.component'

const OOTLE_ASSET = {
  kind: 'ootle',
  tariNetwork: 'Ootle',
  tariToken: 'TARI',
  evmToken: 'wTARI',
  chainId: baseSepolia.id,
  chainName: 'Base Sepolia',
  status: 'active',
  tariDecimals: 6,
  evmDecimals: 18,
  minAmount: 1000,
  maxAmount: 10_000_000,
  highThreshold: 100_000,
  tokenAddress: '0x1111111111111111111111111111111111111111',
  bridgeAddress: '0x2222222222222222222222222222222222222222',
  explorerUrl: 'https://sepolia.basescan.org',
  wrapFeeBps: 50,
  unwrapFeeBps: 50,
} satisfies AssetConfig

const UNFINISHED: BridgeTxDetails = {
  amount: '1000',
  amountToReceive: '995',
  destinationAddress: '0x3333333333333333333333333333333333333333',
  paymentId: '00000000-0000-4000-8000-0000000000bb',
  network: 'Ootle',
  chainId: baseSepolia.id,
  clientToken: 'secret-token',
  ootleTransactionId: 'tx-ootle-1',
}

beforeEach(() => {
  useBridgeStore.setState({ bridgeError: '', unconfirmedPaymentId: '' })
  useModalStore.setState({ isModalOpen: false, modalStep: 1 })
  useTariAccountStore.setState({ ongoingBridgeTx: undefined })
})

describe('getMaxBridgeAmount', () => {
  it('caps unwrap MAX by remainingDailyLimit when below wallet balance and maxAmount', () => {
    const balance = 50_000_000_000n // 50,000 tokens
    const dailyLimit = 12_500_000_000n // 12,500 tokens
    expect(getMaxBridgeAmount(balance, 10_000_000, false, dailyLimit)).toBe(dailyLimit)
    expect(getMaxBridgeAmount(balance, 10_000_000, false, 0n)).toBe(0n)
  })

  it('ignores remainingDailyLimit on wraps and caps by balance and maxAmount', () => {
    const balance = 50_000_000_000n
    const dailyLimit = 12_500_000_000n
    expect(getMaxBridgeAmount(balance, 10_000_000, true, dailyLimit)).toBe(balance)
    expect(getMaxBridgeAmount(balance, 10_000, true, dailyLimit)).toBe(10_000_000_000n)
  })
})

describe('isContinueDisabled', () => {
  const base = {
    isValid: false,
    isDisabled: true,
    ootleWrapInFlight: false,
    burnUnconfirmed: false,
    checkingStoredWrap: false,
    isWrapping: true,
    depositAddress: '',
    hasStoredOotleWrap: false,
  }

  it('enables Continue to recover or dismiss a stored Ootle wrap even when balance or chain is invalid', () => {
    expect(isContinueDisabled(base)).toBe(true)
    expect(isContinueDisabled({ ...base, hasStoredOotleWrap: true })).toBe(false)
  })

  it('keeps Continue disabled while an Ootle wrap is in flight, a burn is unconfirmed, or TU is being checked', () => {
    expect(isContinueDisabled({ ...base, hasStoredOotleWrap: true, ootleWrapInFlight: true })).toBe(true)
    expect(isContinueDisabled({ ...base, hasStoredOotleWrap: true, burnUnconfirmed: true })).toBe(true)
    expect(isContinueDisabled({ ...base, hasStoredOotleWrap: true, checkingStoredWrap: true })).toBe(true)
  })
})

describe('retryStoredOotleWrap', () => {
  const t = (key: string) => key

  it('shows ootle_wrap_maybe_sent with dismiss paymentId when no ootleTransactionId is stored', async () => {
    const finish = vi.fn()
    await retryStoredOotleWrap({ ...UNFINISHED, ootleTransactionId: undefined }, [OOTLE_ASSET], finish, t)

    expect(finish).not.toHaveBeenCalled()
    expect(useBridgeStore.getState().bridgeError).toBe('ootle_wrap_maybe_sent')
    expect(useBridgeStore.getState().unconfirmedPaymentId).toBe(UNFINISHED.paymentId)
    expect(useModalStore.getState().isModalOpen).toBe(true)
  })

  it('keeps the confirmed wrap modal open on step 2 and passes the matching Ootle asset', async () => {
    const finish = vi.fn(async () => {
      setBridgeError('')
      useTariAccountStore.setState({
        ongoingBridgeTx: {
          destinationAddress: UNFINISHED.destinationAddress,
          tokenAmount: '1000000000',
          amountAfterFee: '995000000',
          status: 'PENDING' as never,
          createdAt: new Date().toISOString(),
          paymentId: UNFINISHED.paymentId,
          showModal: true,
          type: 'wrap',
          ootleChainId: baseSepolia.id,
        },
      })
    })

    await retryStoredOotleWrap(UNFINISHED, [OOTLE_ASSET], finish, t)

    expect(finish).toHaveBeenCalledWith(UNFINISHED, OOTLE_ASSET, 1)
    expect(useBridgeStore.getState().bridgeError).toBe('')
    expect(useBridgeStore.getState().unconfirmedPaymentId).toBe('')
    expect(useModalStore.getState().isModalOpen).toBe(true)
    expect(useModalStore.getState().modalStep).toBe(2)
  })

  it('closes the modal instead of falling through to ReviewModal when confirmed without an ongoing modal record', async () => {
    const finish = vi.fn(async () => {
      setBridgeError('')
    })

    await retryStoredOotleWrap(UNFINISHED, [OOTLE_ASSET], finish, t)

    expect(useBridgeStore.getState().bridgeError).toBe('')
    expect(useModalStore.getState().isModalOpen).toBe(false)
  })

  it('transitions to ootle_wrap_unconfirmed with dismiss paymentId when retry ends still pending or rejects', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const finishPending = vi.fn(async () => {})
    await retryStoredOotleWrap(UNFINISHED, [OOTLE_ASSET], finishPending, t)
    expect(useBridgeStore.getState().bridgeError).toBe('ootle_wrap_unconfirmed')
    expect(useBridgeStore.getState().unconfirmedPaymentId).toBe(UNFINISHED.paymentId)

    useBridgeStore.setState({ bridgeError: '', unconfirmedPaymentId: '' })
    const finishRejected = vi.fn(async () => {
      throw new Error('signer timeout')
    })
    await retryStoredOotleWrap(UNFINISHED, [OOTLE_ASSET], finishRejected, t)
    expect(useBridgeStore.getState().bridgeError).toBe('ootle_wrap_unconfirmed')
    expect(useBridgeStore.getState().unconfirmedPaymentId).toBe(UNFINISHED.paymentId)
  })
})
