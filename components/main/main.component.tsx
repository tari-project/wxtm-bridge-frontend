'use client'

import React, { useEffect, useState } from 'react'
import { HiExclamationTriangle } from 'react-icons/hi2'

import { MainComponentProps } from './main.types'
import { useTranslation } from 'react-i18next'
import { TransactionHistory } from '../history/history.component'
import { BridgeForm } from '../bridge-form/bridge-form.component'
import { HomeText } from './home-text'
import { Toast } from '../toast'
import { removeLocalBurn, selectUnconfirmedBurn, useTariAccountStore } from '@/store/account'
import { getExplorerUrl } from '@/utils/bridge-route'
import { buildEtherscanLink } from '@/utils/tariNetwork'
import { openExternalLink } from '@/utils/universe'

import { useBridgeStatus } from '@/hooks/use-bridge-status'
import { useBridgeStore } from '@/store/bridge'
import { useBridgeRoute } from '@/hooks/use-bridge-route'
import useAppStore, { FEATURES_REFRESH_MS, refreshFeatures, TARI_WRAP_COMING_SOON } from '@/store/app'

// TODO - add translation keys

export const MainComponent = ({ remainingDailyLimit }: MainComponentProps) => {
  const { t } = useTranslation('main', { useSuspense: false })
  const [showHistory, setShowHistory] = useState(false)
  const exceededDailyLimit = useBridgeStore((s) => s.exceededDailyLimit)
  const bridgeTxs = useTariAccountStore((s) => s.combinedBridgeTxs)
  const ootleAssets = useBridgeStore((s) => s.ootleAssets)
  const ootleWrapInFlight = useBridgeStore((s) => s.ootleWrapInFlightId !== '')
  const depositAddressUnverified = useBridgeStore((s) => s.depositAddressUnverified)
  const { route } = useBridgeRoute()
  const tariWrapComingSoon = useAppStore((s) => s.features.includes(TARI_WRAP_COMING_SOON))
  useEffect(() => {
    const interval = setInterval(() => void refreshFeatures(), FEATURES_REFRESH_MS)
    return () => clearInterval(interval)
  }, [])
  const showTariWrapNotice = tariWrapComingSoon && route.asset.kind === 'ootle' && route.isWrapping
  const burn = useTariAccountStore(selectUnconfirmedBurn)
  const unconfirmedBurn = burn?.type === 'unwrap' ? burn : undefined

  const notices: string[] = []
  for (const asset of ootleAssets) {
    if (asset.status === 'unwrap_only')
      notices.push(t('chain_retiring', { token: asset.evmToken, chain: asset.chainName }))
  }
  if (ootleWrapInFlight) notices.push(t('ootle_wrap_in_flight'))
  if (route.isWrapping && depositAddressUnverified[route.asset.tariNetwork])
    notices.push(t('deposit_address_unverified'))

  const { isOffline } = useBridgeStatus()

  const offlineMarkup = isOffline ? (
    <div className="flex items-center w-full mx-auto absolute -translate-y-full -top-8">
      <div className="flex flex-col gap-1 items-center p-[25px] w-full rounded-4xl bg-white/30 backdrop-blur-sm  shadow-lg">
        <div className="font-semibold text-center leading-none text-2xl text-black font-poppins flex">
          The bridge is currently down for maintenance.
        </div>
        <div className="font-medium text-center leading-none text-xl text-black font-poppins  flex">
          We&#39;ll be back up and running soon! Thanks for your patience!
        </div>
      </div>
    </div>
  ) : null

  const bridgingMarkup = <BridgeForm remainingDailyLimit={remainingDailyLimit} />

  const mainMarkup = !isOffline ? (
    <div className="mt-6">
      {exceededDailyLimit ? (
        <div className="flex items-center justify-center w-[clamp(480px,50vw,800px)]">
          <div className="p-4 rounded-2xl bg-white/25 backdrop-blur-sm shadow-lg">
            <div className="font-light leading-none text-[16px] text-center text-pretty text-balance">
              We cannot process your transaction because{' '}
              <span className="font-medium">the transaction limit has been reached for the day.</span> Please try again
              tomorrow.
            </div>
          </div>
        </div>
      ) : (
        showTariWrapNotice && (
          <div className="flex items-center justify-center w-[clamp(480px,50vw,800px)]">
            <div
              role="alert"
              className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-amber-100 border border-amber-400 text-amber-900 shadow-lg"
            >
              <HiExclamationTriangle className="shrink-0 text-amber-500" size={22} />
              <div className="font-medium leading-snug text-[15px] text-pretty">{t('tari_wrap_coming_soon')}</div>
            </div>
          </div>
        )
      )}
      {unconfirmedBurn && (
        <div className="flex items-center justify-center w-[clamp(480px,50vw,800px)] mt-2">
          <div className="p-3 rounded-2xl bg-white/25 backdrop-blur-sm shadow-lg">
            <div className="font-light text-[14px] text-center text-pretty">
              {t('earlier_unwrap_pending')}{' '}
              <a
                onClick={(e) =>
                  openExternalLink(
                    buildEtherscanLink(
                      unconfirmedBurn.transactionHash,
                      getExplorerUrl(unconfirmedBurn.unconfirmedBurnChainId!),
                    ),
                    e,
                  )
                }
                className="underline cursor-pointer break-all"
              >
                {unconfirmedBurn.transactionHash}
              </a>{' '}
              <button
                type="button"
                className="underline cursor-pointer font-medium"
                onClick={() => removeLocalBurn(unconfirmedBurn.transactionHash)}
              >
                {t('earlier_unwrap_dismiss')}
              </button>
            </div>
          </div>
        </div>
      )}
      {notices.map((notice) => (
        <div key={notice} className="flex items-center justify-center w-[clamp(480px,50vw,800px)] mt-2">
          <div className="p-3 rounded-2xl bg-white/25 backdrop-blur-sm shadow-lg">
            <div className="font-light leading-none text-[14px] text-center text-pretty text-balance">{notice}</div>
          </div>
        </div>
      ))}
      <div
        className="mb-4 mt-6 flex gap-2"
        style={{
          color: '#000',
          fontFamily: 'Poppins, sans-serif',
          fontSize: '20px',
          fontStyle: 'normal',
          fontWeight: 510,
          lineHeight: '30px',
          letterSpacing: '-1px',
        }}
      >
        <button
          className={`${!showHistory ? 'text-black' : 'text-[#797979] hover:cursor-pointer'}`}
          onClick={() => setShowHistory(false)}
          type="button"
        >
          {t('start_bridging')}
        </button>
        <span className="text-black"> | </span>
        <button
          className={`${showHistory ? 'text-black' : 'text-[#797979] hover:cursor-pointer'}`}
          onClick={() => setShowHistory(true)}
          type="button"
        >
          {t('history')} ({bridgeTxs.length})
        </button>
      </div>

      {showHistory ? <TransactionHistory /> : bridgingMarkup}
    </div>
  ) : null

  return (
    <section className="w-full h-full mx-auto relative md:w-[90vw] lg:w-[85vw]">
      {offlineMarkup}
      <HomeText />
      <Toast />
      {mainMarkup}
    </section>
  )
}
