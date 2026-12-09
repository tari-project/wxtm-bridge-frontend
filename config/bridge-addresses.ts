import { base, baseSepolia, mainnet, sepolia } from 'viem/chains'

// Reviewed constants (CODEOWNERS): where wraps send funds and which token domains unwraps sign for.
// The backend's params must match these; changing one needs a tapplet release (docs/cold-wallet-rotation.md).

// Bridge cold-wallet Tari address (base58) per Universe network name. An empty value blocks wXTM wraps
// on that network.
// TODO(owner): fill in each network in use. Verify every value against the live cold wallet (its own
// wallet's address view, not the backend's params) and state in the PR how each one was checked.
export const TARI_COLD_WALLET_ADDRESSES: Record<string, string> = {
  // Mainnet bridge cold wallet: confirmed against the cold wallet's own address view, 2026-12-09; matches the live
  // backend's /wrap-token/params.
  mainnet: '125RMSQgkVJFhoox9JM9W8q6LRgQ9xkejYAEbgEXg7fkNLji23pVknQYRFnLJ54StNUwctBYzYmGXquJwMTvscgBucP',
  nextnet: '',
  // Dev bridge wallet: getCompleteAddress() of the dev proposer's and finalizer's own bridge wallets, 2026-12-07 (SEC-62).
  esmeralda: 'f2628Lzpwp8TQxF2BotpnS5VVySf4L1RMkwT2KVGY2wN4TZJDNqpuL8wgdkLszSmTSvTgg4sGmTwwzTKp8iPkaLDi15',
}

// Bridge Ootle cold-account address (bech32m) per Ootle network. An empty value blocks wTARI wraps there.
// TODO(owner): fill in, verified against the live cold account the same way.
export const OOTLE_COLD_ACCOUNT_ADDRESSES: Record<string, string> = {
  // Mainnet cold account component_ecaba599…84aa168e (wxtm-bridge-infrastructure#292): confirmed against the
  // cold walletd's own address, 2026-12-09.
  mainnet:
    'otl_1xpc7nvxj87ztqhd4lp2xdm52q4pkyuj9c3jurllmk2fgxfhnvuklenpd4xlusxyj4pnwkyrczmv244krs59u54nhafpvydjj4c9g2dck4mjm5',
  // Dev cold account component_279ddc2c…dfd3: walletd confirmed this deposit address as the account's own,
  // dev proposer and finalizer, 2026-12-07 (SEC-62).
  esmeralda:
    'otl_esm_14ecyysxjz6xl42zzpt4w3qt253s7lu2h900s9842yzg5u94e0v7npkqqwf7zws2xnt7wqwghs75sr6y2cjdsvesak5etzfx9d37t2fgv2td9k',
}

// EIP-712 domain name/version of each token per chain id. Read on-chain via eip712Domain() on 2026-12-02
// (the live tokens were upgraded since deploy, so the deploy scripts' values are stale); Sepolia wXTM on
// 2026-12-04, after the SEC-65 redeploy; Base Sepolia wTARI on 2026-12-07, after the SEC-66 redeploy. A chain
// without an entry refuses to sign unwraps.
export const EIP712_DOMAINS: Record<'wxtm' | 'ootle', Record<number, { name: string; version: string }>> = {
  wxtm: {
    [mainnet.id]: { name: 'wXTM', version: '2' },
    [sepolia.id]: { name: 'wXTM', version: '1' },
  },
  ootle: {
    // Base wTARI 0x715BAa6783d269D142C74b479f091133261c33a2: eip712Domain() read via mainnet.base.org and
    // base-rpc.publicnode.com on 2026-12-09.
    [base.id]: { name: 'WrappedTARI', version: '1' },
    [baseSepolia.id]: { name: 'WrappedTARI', version: '1' },
  },
}
