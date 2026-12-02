# What can replace Reown AppKit in the wallet connection dialog?

Research notes, 2026-12-02, for [blockscout/frontend#3966](https://github.com/blockscout/frontend/issues/3966). Repo state: `main` @ `7ffe78c6d`, `@reown/appkit` 1.7.20, `@reown/appkit-adapter-wagmi` 1.7.20, `wagmi` 2.19.5, `viem` 2.58.6, `@tanstack/react-query` 5.108.4, Next.js 16.4.6, React 19.3.1, Chakra UI 3.36.1.

How the facts were gathered, so each can be re-checked:

- **Registry**: versions, dates, `license` fields, dependency lists and peer ranges come from `https://registry.npmjs.org/<package>` on 2026-12-02.
- **Tarball**: a license marked "tarball" was read from the `LICENSE` / `LICENSE.md` file inside the published tarball (`npm pack <package>@<version>`), not from the manifest field. The issue already showed the field lags the file.
- **Tree**: transitive dependency sets were resolved with `npm install --package-lock-only --ignore-scripts` in an empty directory, one per candidate, and the `license` field of every resolved package was read from the lock file. This is npm's resolution with peers auto-installed; pnpm in this repo resolves differently, so the package counts are indicative, not exact. Licenses of transitive packages are **field only** unless a row says "tarball".
- **Not done**: no candidate was installed into or built with this app. Compatibility statements come from peer ranges, docs and source, not from a running build.

"Verified" below means read from one of these sources in this session. "Inferred" is marked as such.

## TL;DR / Recommendation

**Build the dialog ourselves on plain `wagmi` 3 connectors with the repo's Chakra toolkit. No maintained pre-built dialog meets the issue's four requirements, and the WalletConnect part needs a decision of its own.**

1. **The suspicion about WalletConnect is correct, on both counts.** Since 2.21.9 (2025-09-18) every `@walletconnect/*` protocol package ships the *WalletConnect Community License*, with the same terms as AppKit's: 500 MAU / 2.5M RPC thresholds, mandatory connection to the Reown network, copyright notice and license copy. And `@walletconnect/ethereum-provider`, the package behind wagmi's own `walletConnect` connector, has had `@reown/appkit` as a hard dependency since 2.20.0 (2025-04-15). Details in §2.
2. **A `@reown`-free, permissively licensed QR flow exists only on a frozen line**: `@walletconnect/universal-provider` / `sign-client` / `core` / `utils` / `types` at **2.21.8** (2025-08-11, Apache-2.0 in the tarball, no `@reown/*` anywhere in their tree). It gets no further fixes, so it trades AppKit's freeze for a smaller one. The relay behind it is still a Reown service that needs an account and a project ID and has its own terms (§2.4).
3. **`wagmi` 2 itself drags `@reown/appkit` in.** `wagmi` 2.19.5 hard-depends on `@wagmi/connectors` 6.2.0 → `@walletconnect/ethereum-provider` 2.21.1 → `@reown/appkit` 1.7.8, and on `@metamask/sdk` 0.33.1, whose license is a ConsenSys non-commercial one. So "no `@reown/*` packages" is unreachable for anything that stays on `wagmi` 2, which rules out RainbowKit and ConnectKit as they stand: both peer on `wagmi` 2 only. `wagmi` 3 made every connector SDK an optional peer; its own tree is 24 packages, all MIT.
4. **Ranking**: (1) custom dialog on `wagmi` 3, with WalletConnect QR on the pinned 2.21.8 line and optional; (2) the same dialog without WalletConnect QR, if the frozen line or the relay terms are not acceptable; (3) stay on AppKit 1.7.20 until one of those lands. RainbowKit, ConnectKit, Web3-Onboard, OnchainKit and the hosted kits (Dynamic, Privy, thirdweb, Para) are ruled out, each for a reason in §4.
5. **Side effect worth having**: today the whole "Blockchain interaction" feature is off without a Reown project ID. On plain `wagmi`, injected wallets need none, so the project ID can become optional and gate only the QR option.

---

## 1. Current-usage inventory

### 1.1 Where the integration lives

`src/features/connect-wallet/` (31 files; `CONTEXT.md` there explains the lazy-loading design). Only two files import `@reown/*`:

| File | `@reown` surface |
|---|---|
| `utils/wagmi-config.ts` | `WagmiAdapter` from `@reown/appkit-adapter-wagmi` builds the wagmi config when the feature is on; `AppKitNetwork` type. When the feature is off the file already calls wagmi's `createConfig` directly |
| `utils/runtime.ts` | dynamic `import('@reown/appkit/react')` → `createAppKit(...)`; `appKit.ready()`, `appKit.open()`, `appKit.subscribeState()`, `appKit.setThemeMode()` |

Everything else in the feature talks to wagmi or to the feature's own Bridge store: `context.tsx`, `components/Web3ProviderInner.tsx`, `components/Web3Boundary.tsx`, `components/AccountPublisher.ts`, `hooks/account/useAccountReown.ts`, `hooks/wallet/useWalletReown.ts`, `utils/bridge.ts`. The two `*Reown` hooks contain no AppKit call; they are named after the connector mode.

`wagmi` is imported by 27 files: 8 in the feature, 12 consumers outside it (contract read/write, the Optimism and Arbitrum claim flows, the Revoke essential dapp, the marketplace iframe bridge), the two test harnesses (`playwright/TestApp.tsx`, `vitest/lib.tsx`) and 5 specs. None of the consumers import `@reown/*`. `useWallet` is imported by 12 files; seven feature roots are wrapped in `Web3Boundary`.

### 1.2 What the app uses from AppKit

| Capability | Used? | Owner today | Notes |
|---|---|---|---|
| Connect dialog (wallet list, connecting and error states) | **Yes** | AppKit only | `<w3m-modal>` web component, opened with `appKit.open()` |
| Injected wallets through EIP-6963 | **Yes** | wagmi | `multiInjectedProviderDiscovery: true` is a wagmi `createConfig` option; AppKit only renders the result. The repo adds its own guard for malformed announces (`utils/install-eip6963-announce-guard.ts`) |
| WalletConnect QR pairing | **Yes** | AppKit | the adapter depends on `@walletconnect/universal-provider` 2.21.7 (registry) and AppKit renders the QR |
| "All Wallets" directory with search | **Yes** (the smoke test clicks it) | AppKit + Reown service | the list is not in the bundle; the CSP's `*.web3modal.com` / `*.web3modal.org` entries are presumably its hosts (inferred, not traced) |
| Featured wallets | **Yes** | AppKit + Reown service | `featuredWalletIds` from `NEXT_PUBLIC_WALLET_CONNECT_FEATURED_WALLET_IDS`; the IDs are WalletGuide IDs per `docs/ENVS.md` |
| Excluded wallets | No | — | not configured |
| Connected-account view | **Yes** | AppKit only | the gear button in the profile popover calls `openModal()` while connected, which opens AppKit's account view |
| Coinbase Wallet | **Yes** | wagmi | `coinbaseWallet(...)` from `wagmi/connectors`, passed to the adapter so telemetry stays off (CSP) |
| Network switching | **Yes** | wagmi | `switchChain` from `wagmi/actions` and `useSwitchChain`; `syncConnectedChain: false` is a wagmi option. AppKit contributes only `allowUnsupportedChain: true`; app code never opens AppKit's network view |
| Theming | **Yes** | AppKit only | four `--w3m-*` variables (font, accent, radius, z-index) and `setThemeMode` synced to the app color mode |
| Modal open state | **Yes** | AppKit only | `subscribeState` feeds `useWallet().isOpen` (button spinners) |
| Analytics events | No (AppKit's) | own | `features.analytics: false`; the `Wallet connect` events are the app's own, fired from `useWalletReown` |
| Email / social login | No | — | `email: false`, `socials: []` |
| On-ramp, swaps | No | — | `onramp: false`, `swaps: false` |
| Smart accounts, SIWE | No | — | not configured; sign-in with wallet goes through wagmi `signMessage` |
| Non-EVM namespaces | No | — | only the wagmi adapter is registered |
| Reconnect, persistence | **Yes** | wagmi + own | wagmi reconnects; the optimistic address is the app's own `bs:wallet` flag |

So a replacement has to supply exactly four things AppKit owns today: **the dialog, the WalletConnect QR view, a connected-account view, and theming**. Everything else is already plain wagmi. The wallet directory and featured wallets are Reown-hosted data and do not carry over to anything that is not AppKit.

### 1.3 What self-hosters configure

From `docs/ENVS.md` ("Blockchain interaction (writing to contract, etc.)"):

| Variable | Role | After a replacement |
|---|---|---|
| `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID` | marked Required; `config.ts` turns the **whole feature off** without it, injected wallets included | still needed for WalletConnect QR; no longer needed for injected wallets |
| `NEXT_PUBLIC_WALLET_CONNECT_FEATURED_WALLET_IDS` | Reown directory IDs | has no meaning outside AppKit; a deprecation |

### 1.4 Repo plumbing tied to AppKit

- `.github/renovate.json`: the `@reown/**` `<1.8.0` cap and the "wallet stack" group.
- `pnpm-workspace.yaml`: `@wagmi/connectors` override, `@walletconnect/utils@2.21>query-string: "-"`, the `zod` audit exception (held open by `@reown/appkit-wallet`), `allowBuilds` for `@reown/appkit`, and the LI.FI peer rules pinned to `wagmi` 2.19.5.
- `patches/@lifi__widget-light@4.3.2.patch`: written against `wagmi` 2, while `@lifi/widget-light` 4.3.2 itself peers on `wagmi ^3.6.16` (verified in `node_modules`). AppKit is what holds this patch in place.
- `src/server/csp/policies/connect-wallet.ts`, `src/services/rollbar/clientConfig.ts` (relay error filters), `next.config.js` (a fallback for `@metamask/sdk`), `playwright-ct.config.ts` plus `playwright/mocks/modules/@reown/appkit/react.js`, `tools/smoke/wallet.smoke.ts` and `swap.smoke.ts` (both locate `w3m-modal`), `docs/DEPENDENCIES.md` (manual wallet check).
- Lock file: 19 `@reown/*` entries (1.7.20, plus 1.7.8 through wagmi 2) and `@walletconnect/*` at 2.21.0, 2.21.1 and 2.21.7.

The sibling `app-sdk` repo does not depend on `@reown/*` or `@walletconnect/*` (no match in its `package.json`, lock file or `src/`).

---

## 2. WalletConnect: dependency and licensing

The hypothesis to test: WalletConnect QR pairing in general, wagmi's connector included, now depends on Reown-maintained packages, possibly `@reown/appkit` itself, and the WalletConnect packages may have been relicensed. **Both halves are confirmed.**

### 2.1 License

| Package set | Last permissive version | First restricted version | Evidence |
|---|---|---|---|
| `@walletconnect/ethereum-provider`, `universal-provider`, `sign-client`, `core`, `utils`, `types` | **2.21.8**, 2025-08-11: field `Apache-2.0`, tarball `LICENSE` is Apache-2.0 | **2.21.9**, 2025-09-18: field `SEE LICENSE IN LICENSE.md`, tarball `LICENSE.md` is the "WalletConnect Community License Agreement, Release Date: 20 August 2025" | tarballs of all six packages at 2.21.8 and 2.21.9; the file is byte-identical across the six and across 2.21.9 and 2.26.1 |
| `@reown/appkit` | **1.8.0**, 2025-08-25: tarball `LICENSE` is Apache-2.0 | **1.8.1**, 2025-08-26: tarball `LICENSE.md` is the "Reown Community License Agreement, Release Date: 25 August 2025"; the field stays `Apache-2.0` until 1.8.3 (2025-09-08) | tarballs of 1.7.8, 1.7.20, 1.8.0, 1.8.1, 1.8.2, 1.8.3, 2.0.0 |

Unlike AppKit, the WalletConnect packages changed the field and the file in the same release, so there the field is accurate. Latest on 2026-12-02 is 2.26.1 (2026-11-26), still under the Community License.

The change in the source repo: [commit `0239c61`](https://github.com/WalletConnect/walletconnect-monorepo/commit/0239c6170c3c300a73fac76c730aaa5586671067), [PR #6867 "chore: license"](https://github.com/WalletConnect/walletconnect-monorepo/pull/6867), merged 2025-08-20. Current text: [LICENSE.md](https://github.com/WalletConnect/walletconnect-monorepo/blob/v2.0/LICENSE.md). WalletConnect's own notice: ["License Update"](https://docs.walletconnect.com/license-update), which is undated.

Terms of the WalletConnect Community License that matter here, read from the 2.26.1 tarball of `@walletconnect/sign-client`:

- §3: a commercial license is required above a "Monthly RPC limit of 2,500,000" or a "Monthly MAU limit of 500", where an MAU is "a unique externally owned account that authenticates and connects to your app in a 30 day period" or a unique embedded wallet. Reown may change the thresholds.
- §2b: "all use, distribution or derivatives works … must connect to the proprietary Reown gateway infrastructure".
- §2a: a "Portions © 2025 Reown, Inc. All Rights Reserved" notice and a copy of the license with anything distributed.
- §1c: rights in any modification are assigned to Reown.
- §8a: "You may not use older versions of the SDK to circumvent the terms applicable to new versions you choose to download or use."

These are the terms the issue rejects for AppKit. Small helper packages under the same scope (`@walletconnect/jsonrpc-*`, `logger`, `keyvaluestorage`, `relay-api`, `relay-auth`, `time`, …) come from a different repo and carry `MIT` in the field (tree; not checked in tarballs).

### 2.2 Dependency on `@reown/appkit`

`@walletconnect/ethereum-provider` dependency history (registry):

| Versions | QR modal dependency |
|---|---|
| 2.8.0 – 2.19.4 (to 2025-04-15) | `@walletconnect/modal` (Apache-2.0 field; deprecated on npm, [repo archived](https://github.com/WalletConnect/modal)) |
| 2.20.0 (2025-04-15) – 2.21.0 | `@reown/appkit` 1.7.3, exact pin, a regular dependency |
| 2.21.1 – 2.21.8 | `@reown/appkit` **1.7.8** (Apache-2.0, tarball) |
| 2.21.9 | `@reown/appkit` 1.8.1 (Reown Community License, tarball) |
| 2.26.1 (latest) | `@reown/appkit` **1.8.19** (`SEE LICENSE IN LICENSE.md`) |

The provider loads AppKit only for its built-in QR modal: in the 2.21.8 build the single reference is `await import("@reown/appkit/core")` inside the `showQrModal` branch, with a catch that says "To use QR modal, please install @reown/appkit package" (tarball, `dist/index.es.js`). With `showQrModal: false` it is never executed, but the package is still declared, installed and locked.

The lower layers do not reference AppKit at all. At 2.21.8, `universal-provider`, `sign-client`, `core`, `utils` and `types` have no `@reown/*` import in their builds and none in their resolved tree (103 packages, all permissive by field).

### 2.3 What wagmi does

- **wagmi 2**: `@wagmi/connectors` 6.2.0 lists `@walletconnect/ethereum-provider` 2.21.1 as a hard dependency, so every wagmi 2 install contains `@reown/appkit` 1.7.8. `wagmi` 2.19.5 (2025-11-19) is the last 2.x release; nothing has been published on the 2.x line since 3.0.0 shipped the same day.
- **wagmi's maintainers hit the same wall.** The [2.x connector docs](https://2.x.wagmi.sh/react/api/connectors/walletConnect) carry a warning, added in [commit `65cf154`](https://github.com/wevm/wagmi/commit/65cf1544d65bfb1fb830c405a371e8cd3c3fb73e) (2025-10-31): "Normally the Wagmi team would upgrade `@walletconnect/ethereum-provider` to a fixed version for you, but `@walletconnect/ethereum-provider` was relicensed recently from Apache to a non-permissive license. We are trying to get the WalletConnect team to release a version that closes the vulnerability under the old Apache license." In [discussion #4845](https://github.com/wevm/wagmi/discussions/4845) a maintainer wrote on 2025-10-29 that they were "working with them on revising the license for versions post-`1.8.0`". No outcome is recorded there, and 2.26.1 is still under the Community License.
- **wagmi 3** ([PR #4857](https://github.com/wevm/wagmi/pull/4857), 2025-11-19) answered by making every connector SDK an optional peer: "All connector dependencies are now optional peer dependencies" ([migration guide](https://wagmi.sh/react/guides/migrate-from-v2-to-v3)). `@wagmi/connectors` 8.2.5 (2026-11-30) has no dependencies and peers on `@walletconnect/ethereum-provider@^2.21.1`, optional. The [v3 connector docs](https://wagmi.sh/react/api/connectors/walletConnect) label that package's license as non-OSI-compliant. The range `^2.21.1` admits both the last Apache release (2.21.8) and every Community License release, so the consumer chooses by what it pins.
- `showQrModal` is documented: when disabled, listen for a `message` event with `{ type: 'display_uri'; data: string }` "and render your own QR code" ([docs](https://wagmi.sh/react/api/connectors/walletConnect)).

### 2.4 The relay is a separate condition

Independent of any npm license:

- The connector's `projectId` is required and the default `relayUrl` is `wss://relay.walletconnect.com` ([wagmi docs](https://wagmi.sh/react/api/connectors/walletConnect)). The ID comes from the Reown dashboard ([Relay docs](https://docs.reown.com/cloud/relay)), which needs an account: "To access our Services as a business, you must create an account … and create a project" ([Reown Terms of Service](https://reown.com/terms-of-service), §1, effective 2026-07-27).
- The same terms tie the service to the SDK license: "By accessing or using the Services, you confirm that you have read, understood, and agree to the SDK License" (§2.1), restate the thresholds, "currently 2,500,000 monthly RPCs or 500 monthly active users" (§2.3), and allow suspension for "excessive, abusive, or threshold-exceeding usage" (§6.2).
- The free plan enforces it: "Exceeding your usage on the Starter tier will pause your project" ([Starter plan](https://docs.reown.com/appkit/paid-plans/starter)).
- **Sources conflict on what counts.** The license defines an MAU as an externally owned account that "authenticates and connects". Reown's [FAQ](https://docs.reown.com/appkit/faq) says of the 500 MAU threshold that "only authenticated users count toward this, not self-custodial connections", and that the RPC threshold "only applies if you use Reown's built-in RPC". Blockscout uses its own RPC transports and plain wallet connections, so by the FAQ's reading an instance would stay under both. The license text is the binding one and is less clear.
- No supported self-hosted relay was found. The only public server, [WalletConnect/relay](https://github.com/WalletConnect/relay), is a "minimal relay server", archived, last pushed 2023-04-14. The [pairing URI](https://github.com/WalletConnect/walletconnect-specs/blob/main/docs/specs/clients/core/pairing/pairing-uri.md) carries a relay protocol name (`irn`), not a relay address, so a wallet and a dapp on different relays would not meet (inferred from the spec, not tested). The [protocol specs](https://github.com/WalletConnect/walletconnect-specs) are MIT.

For a self-hoster this is the status quo: each instance already brings its own project ID. The replacement does not make it worse, and making the ID optional makes it avoidable.

### 2.5 Plain answer

**Does a fully `@reown`-free, permissively licensed WalletConnect QR flow exist today?** Yes, but only on frozen versions, and it still runs through Reown's relay.

| Route | Packages | `@reown/*` | License | Cost |
|---|---|---|---|---|
| A. wagmi 3 `walletConnect({ showQrModal: false })`, our own QR | `@walletconnect/ethereum-provider` **2.21.8** exact, with its `@reown/appkit` 1.7.8 dependency removed by a pnpm override (`"-"`, the mechanism `pnpm-workspace.yaml` already uses for `query-string`) | none after the override; Apache-2.0 1.7.8 without it | Apache-2.0 (tarball) | least code. Untested: the bundler must also be told the dynamic `@reown/appkit/core` import is absent |
| B. our own connector, our own QR | `@walletconnect/universal-provider` **2.21.8** exact | none, no override needed | Apache-2.0 (tarball) | a connector to own; wagmi's MIT one is the template |
| C. pre-AppKit provider | `@walletconnect/ethereum-provider` ≤ 2.19.4 with `@walletconnect/modal` | none | Apache-2.0 (field) | older still, deprecated modal; no reason to prefer it over A or B |
| D. current versions | `@walletconnect/*` 2.26.1 | `@reown/appkit` 1.8.19 through `ethereum-provider`; none through `universal-provider` | WalletConnect / Reown Community License | fails the issue's license requirement |

What the freeze costs: 2.21.8 is from August 2025. `npm audit` on its tree reports `decode-uri-component` through `query-string` 7.1.3 and `ws` through an exactly pinned `viem` 2.31.0, both of which this repo already overrides, and it adds a second `viem` copy. A third party asked on 2026-11-10 for an Apache-compatible backport branch from 2.21.8 ([issue #7393](https://github.com/WalletConnect/walletconnect-monorepo/issues/7393)); it is open with no maintainer reply. thirdweb has pinned `sign-client` and `universal-provider` at 2.21.8 from 5.105.46 (2025-09-13) through 5.122.1 (2026-10-30), which suggests the line still pairs against the live relay (inferred; their reason is not stated).

---

## 3. Comparison

Versions and dates as of 2026-12-02. "WC" is the `@walletconnect/*` protocol packages. Trees are npm-resolved with the peers each candidate needs.

| Candidate | Version (released) | License, tarball | `@reown/*` in tree | WC in tree | Account / key needed | wagmi 3 | React 19 | Last 12 months | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| Custom dialog on `wagmi` 3 | wagmi 3.7.12 (2026-11-30) | MIT | **none** (optional peers) | only what we pin: 2.21.8, Apache-2.0 | none for injected; Reown project ID for QR | **yes** | yes (`react >=18`) | 51 wagmi releases | **recommended** |
| RainbowKit | 2.2.11 (2026-05-06) | MIT | 1.7.8, through wagmi 2 | 2.21.1, Apache-2.0 | Reown project ID, mandatory | **no** (`wagmi ^2.9.0`) | yes | 2 releases | ruled out |
| ConnectKit | 1.9.2 (2026-03-24) | BSD-2-Clause (repo; no file in tarball) | 1.7.8, through wagmi 2 | 2.21.1, Apache-2.0 | Reown project ID | **no** (`wagmi 2.x`) | **no** (`17.x \|\| 18.x`) | 1 release | ruled out |
| AppKit 1.7.20 (stay) | 1.7.20 (2025-08-19) | Apache-2.0 | it is `@reown` | 2.21.7, Apache-2.0 | Reown project ID | no | yes | frozen | baseline |
| AppKit 2.0.0 | 2.0.0 (2026-11-16) | Reown Community License | it is `@reown` | 2.23.7, Community License | Reown project ID | yes (`>=3.0.0`) | yes | 11 releases | excluded by the issue |
| thirdweb | 5.122.1 (2026-10-30) | Apache-2.0 | 1.7.8 (npm tree) | 2.21.8, Apache-2.0 | thirdweb account + client ID | no (adapter: `@wagmi/core ^2.16.0`) | yes | 29 releases | ruled out |
| Dynamic | 5.22.0 (2026-11-27) | MIT | **1.8.11**, Community License | 2.23.2, Community License | Dynamic environment ID, paid | conflicting: docs say v3, the connector peers on `wagmi ^2.14.11` | yes | 169 releases | ruled out |
| Privy | 3.52.2 (2026-12-02) | Apache-2.0 | **1.8.19**, Community License | 2.26.0, Community License | Privy app ID | yes (`wagmi >=2`) | yes | 79 releases | ruled out |
| Para | 3.30.0 (2026-11-27) | **none declared** | 1.8.11, Community License | 2.23.x, Community License | Para API key | yes (`^2.5.0 \|\| ^3.0.0`) | yes | 66 releases | ruled out |
| Web3-Onboard | core 2.24.1 (2025-04-14) | MIT (field; no file in tarball) | **1.8.19**, Community License | 2.26.1, Community License | Reown project ID for QR | no (its wagmi module pins `@wagmi/core` 2.10.4) | yes (`react >=16.8`; the UI is Svelte) | **0 releases** | ruled out |
| OnchainKit | 1.1.3 (2026-09-21) | MIT | 1.7.8, through wagmi 2 | 2.21.1 | — | no (`wagmi ^2.16`) | yes | **archived** | dead |
| Web3Modal | `@web3modal/wagmi` 5.1.11 (2024-10-02) | Apache-2.0 | none of its own | 2.16.1, Apache-2.0 | Reown project ID | no | — | deprecated | dead |

Resolved package counts, as a rough weight proxy (npm, peers included): current stack 436; `wagmi` 3 alone 24; `wagmi` 3 + `@walletconnect/ethereum-provider` 2.21.8 + `@coinbase/wallet-sdk` 197, or 127 with the `@reown/*` edges cut; RainbowKit + wagmi 2 425; ConnectKit + wagmi 2 485; Web3-Onboard 347; Privy 369; thirdweb 654; Dynamic 681; Para 1,424. No project publishes a first-party bundle-size figure that was found in this session.

---

## 4. Candidates

### 4.1 Custom dialog on plain `wagmi` 3 connectors

**What it is.** wagmi's documented "build your own" path: `useConnectors` / `useConnect` to list and connect, `useConnection` / `useDisconnect` for the connected state ([Connect Wallet guide](https://wagmi.sh/react/guides/connect-wallet)), rendered with the repo's own `src/toolkit/chakra/dialog.tsx`. The same guide's list of pre-built options names ConnectKit, Dynamic and Privy; AppKit and RainbowKit are not on it.

**License and tree.** `wagmi` 3.7.12, `@wagmi/core` 3.6.10, `@wagmi/connectors` 8.2.5, `mipd` 0.0.7: MIT (tarballs). The resolved tree for `wagmi` + `viem` + `@tanstack/react-query` + React is 24 packages, all MIT, no `@reown/*`, no `@walletconnect/*`. Connector SDKs are opt-in peers ([migration guide](https://wagmi.sh/react/guides/migrate-from-v2-to-v3)):

| Connector | Peer to install | License |
|---|---|---|
| injected, EIP-6963 | none | — |
| `coinbaseWallet` (used today) | `@coinbase/wallet-sdk@^4.3.6` | Apache-2.0 (tarball) |
| `baseAccount` | `@base-org/account@^2.5.1` | Apache-2.0 (tarball) |
| `walletConnect` | `@walletconnect/ethereum-provider@^2.21.1` | Apache-2.0 only up to 2.21.8 (§2) |
| `metaMask` | `@metamask/connect-evm@^2.1.0` | **ConsenSys license, "solely for Non-Commercial Use"** (tarball, 2.1.1); do not install. The MetaMask extension should connect through EIP-6963 without it (inferred; it is what the injected path does today) |
| `safe` | `@safe-global/safe-apps-provider`, `@safe-global/safe-apps-sdk` | MIT (field; no file in tarball) |

Today's tree already contains `@metamask/sdk` 0.33.1 under the same kind of ConsenSys non-commercial license (tarball; the manifest has no `license` field), forced in by wagmi 2's hard dependency. So the issue's "every dependency permissive" requirement is not met by the current lock file either. Moving to wagmi 3 removes it.

**Hosted service.** None for injected wallets. WalletConnect QR needs a Reown project ID (§2.4), exactly as now.

**Compatibility.** Peers: `react >=18`, `viem 2.x`, `@tanstack/react-query >=5`, `typescript >=5.9.3` (optional). `ssr` is a `createConfig` flag, default `false`, which is what the repo's client-only lazy config wants. v3 renames `useAccount` → `useConnection`, `useAccountEffect` → `useConnectionEffect`, `useSwitchAccount` → `useSwitchConnection`, and replaces the named mutation functions (`switchChainAsync`, `writeContractAsync`, …) with `mutate` / `mutateAsync`. 3.7.12 still exports every old name as a deprecated alias (tarball, `dist/types/`), so the consumers, which call the named mutation functions 39 times outside tests, should compile unchanged (types read, not compiled). `@lifi/widget-light` 4.3.2 already peers on `wagmi ^3.6.16`, so its wagmi 2 patch should no longer be needed (not tested).

**EIP-6963.** `multiInjectedProviderDiscovery`: "Enables discovery of injected providers via EIP-6963 using the mipd library and converting to injected connectors", default `true` ([createConfig](https://wagmi.sh/react/api/createConfig)). [EIP-6963](https://eips.ethereum.org/EIPS/eip-6963) is Final, and each announced provider carries its own `name` and `icon`, so the installed-wallet list needs no wallet registry.

**Maintenance.** wagmi: 51 stable releases in the last 12 months, latest two days ago. The dialog itself becomes ours to maintain.

**Customization.** Total: it is toolkit components. No `--w3m-*` variables, no color-mode sync, no web component, no shadow DOM in the tests.

**Migration effort** (rough estimate, not measured): 40–60 agent-hours plus 10–15 hours of review and manual wallet checks.

- Replace: `utils/wagmi-config.ts` (drop `WagmiAdapter`; the disabled-mode branch is already the target shape), `utils/runtime.ts` (drop `createAppKit`; modal state becomes a small store of ours), the theme-sync effect in `context.tsx`, `config.ts` (project ID optional).
- Build: wallet list, connecting and error states, QR view (`qrcode` is already a dependency, used by `AddressQrCode.tsx`), connected-account view for the gear button.
- Keep: Bridge, `AccountPublisher`, `Web3Boundary`, the lazy-loading design, the `useWallet` / `useAccount` contracts, the analytics events.
- Around it: the plumbing in §1.4, the two smoke tests, the Playwright mock, deprecating `NEXT_PUBLIC_WALLET_CONNECT_FEATURED_WALLET_IDS`.

**Gaps against AppKit.** No "All Wallets" directory or search, no featured wallets. On a phone browser there are no injected wallets, so the QR view is not enough; mobile needs deep links into wallet apps, which this research did not verify (§6).

### 4.2 RainbowKit

**License.** `@rainbow-me/rainbowkit` 2.2.11: MIT (tarball). But 2.2.11 raised its `ua-parser-js` dependency from `^1.0.37` to `^2.0.9`, and `ua-parser-js` has been **AGPL-3.0-or-later** since 2.0.0 (2024-11-18; tarball of 2.0.10). RainbowKit 2.2.10 (2025-12-07) still resolves the MIT 1.x line. So the latest RainbowKit fails the permissive-dependency requirement on its own, before WalletConnect is considered.

**`@reown` / WalletConnect.** It imports the connector from `wagmi/connectors`, so on wagmi 2 its tree has `@walletconnect/ethereum-provider` 2.21.1 and `@reown/appkit` 1.7.8 (both Apache-2.0), and `@metamask/sdk` 0.33.1. It renders its own QR with `showQrModal: false`, and also offers the provider's "official" modal, which since 2.20.0 is AppKit.

**Hosted service.** "Every dApp that relies on WalletConnect now needs to obtain a `projectId` from WalletConnect Cloud" ([installation](https://rainbowkit.com/docs/installation)); the build carries the matching error, "No projectId found. Every dApp must now provide a WalletConnect Cloud projectId" (tarball).

**Compatibility.** Peers: `wagmi ^2.9.0`, `viem 2.x`, `react >=18`, `@tanstack/react-query >=5`. **No wagmi 3.** The record is contradictory: the wagmi 3 PR [#2591](https://github.com/rainbow-me/rainbowkit/pull/2591) was closed unmerged on 2026-07-07, while a maintainer closed the tracking issue [#2626](https://github.com/rainbow-me/rainbowkit/issues/2626) on 2026-05-05 with "RainbowKit v3 with Wagmi v3 support is out today!". The registry has no 3.x (`latest` is 2.2.11, there is no pre-release tag) and `main` still declares `wagmi ^2.9.0`. Docs say it works under Turbopack and webpack, with `ssr: true` for SSR.

**EIP-6963.** Yes, through wagmi's discovery (`isEIP6963Connector` in the build).

**Maintenance.** Two releases in 12 months (2.2.10, 2.2.11); repo last pushed 2026-10-01; 67 open issues and PRs.

**Customization.** Theme objects and a custom theme API; `ConnectButton.Custom` replaces the button only, the modals stay RainbowKit's ([docs](https://rainbowkit.com/docs/custom-connect-button)). Styling is vanilla-extract with its own stylesheet, not Chakra tokens.

**Migration effort.** Low, roughly 12–20 agent-hours, since it sits on the wagmi config the repo already has. It does not deliver the issue: `@reown/appkit` stays in the lock file and wagmi stays on 2.

**Verdict.** Ruled out: no wagmi 3, AGPL transitive in the latest release, mandatory project ID.

### 4.3 ConnectKit (Family)

**License.** BSD-2-Clause per the [repo LICENSE](https://github.com/family/connectkit/blob/main/LICENSE); the 1.9.2 tarball ships no license file and its field reads `BSD-2-Clause license`, which is not a valid SPDX id and trips license checkers. It depends on `@aave/account` (Apache-2.0, tarball).

**`@reown` / WalletConnect.** Same as RainbowKit: through wagmi 2. **Hosted service.** `walletConnectProjectId` is listed under "Required API Keys" ([docs](https://family.co/docs/connectkit/getting-started)).

**Compatibility.** Peers `react 17.x || 18.x`, `wagmi 2.x` ([package.json on `main`](https://github.com/family/connectkit/blob/main/packages/connectkit/package.json)). **Neither React 19 nor wagmi 3.** An install error under React 19 has been open since 2025-09-12 ([#473](https://github.com/family/connectkit/issues/473)). It bundles `styled-components` 5 and `framer-motion` 6.

**Maintenance.** One release in 12 months; the last commits are dependency bumps and Aave branding (2026-03).

**Customization.** Theming pages for themes, fonts, border radius and colors, a theme builder, and `ConnectKitButton.Custom` for the button ([docs](https://family.co/docs/connectkit/getting-started)).

**Verdict.** Ruled out on peer ranges alone.

### 4.4 Stay on Apache-licensed AppKit or Web3Modal (baseline)

- **AppKit 1.7.20** (2025-08-19): Apache-2.0 (tarball), what the app runs. Frozen with its exact pins (`@walletconnect/universal-provider` 2.21.7); holds wagmi at 2 and the LI.FI patch in place. 1.8.0 (2025-08-25) is the last tarball with the Apache text and buys nothing.
- **AppKit 2.0.0** (2026-11-16): its wagmi adapter peers on `wagmi >=3.0.0`, so the wagmi blocker is gone upstream, under the Reown Community License.
- **Web3Modal** `@web3modal/wagmi` 5.1.11 (2024-10-02): Apache-2.0 (tarball), deprecated on npm with "Web3Modal is now Reown AppKit". Older than what we have.

Viable only as the holding position it already is.

### 4.5 thirdweb Connect

Apache-2.0 (tarball). It ships its own connection layer; a separate adapter, `@thirdweb-dev/wagmi-adapter` 0.2.222, bridges to wagmi and peers on `@wagmi/core ^2.16.0`. Needs a thirdweb account, a project and a client ID ([getting started](https://portal.thirdweb.com/react/v5/getting-started)); the [pricing page](https://thirdweb.com/pricing) lists plans from $99/month with wallet-based metering and does not say whether external-wallet connections are free. Notable only as evidence: it pins WalletConnect at 2.21.8, the last Apache release. 654 packages. Ruled out: every self-hoster would need a vendor account, and it sits beside wagmi rather than on it.

### 4.6 Dynamic, Privy, Para

All three are hosted identity and embedded-wallet products; external-wallet connection is a side feature.

| | Key | Pricing signal | License | Tree |
|---|---|---|---|---|
| Dynamic | environment ID from the Dynamic console ([quickstart](https://www.dynamic.xyz/docs/react/reference/quickstart)) | `dynamic.xyz/pricing` now redirects to [Fireblocks](https://www.fireblocks.com/dynamic-pricing): $249/month up to 5,000 MAU, no free production tier | MIT (tarball) | `@walletconnect/ethereum-provider` 2.23.2 and `@reown/appkit` 1.8.11, Community License; `@metamask/connect-evm` |
| Privy | app ID from the Privy dashboard ([setup](https://docs.privy.io/basics/react/setup)) | [free to 499 MAU](https://www.privy.io/pricing), then $299/month | Apache-2.0 (tarball); `@privy-io/wagmi` declares none | hard dependency on `@walletconnect/ethereum-provider` 2.26.0 → `@reown/appkit` 1.8.19 |
| Para | API key from the developer portal ([quickstart](https://docs.getpara.com/v2/react/quickstart)) | not found | **no license field and no license file** in the 3.30.0 tarball | 1,424 packages, Community License WC, an AGPL and three LGPL packages |

All three pull the relicensed WalletConnect packages, so they fail the license requirement in addition to the hosting one. This repo removed its Dynamic integration on 2026-11-16 ([#3899](https://github.com/blockscout/frontend/pull/3899)) for bundle weight and because no instance used it. Ruled out.

### 4.7 Web3-Onboard

MIT by field. The repo now resolves to [thirdweb-dev/web3-onboard](https://github.com/thirdweb-dev/web3-onboard) (formerly `blocknative/web3-onboard`). No package of the four checked has had a release in 12 months; the last commits are from 2026-05. `@web3-onboard/walletconnect` 2.6.3 depends on `@walletconnect/ethereum-provider ^2.21.10`, a range that starts inside the Community License. Its UI is Svelte (`svelte ^3.49.0` is a dependency of the core), themed by a theme object or CSS variables, and its wagmi module `@web3-onboard/wagmi` 2.0.1 pins `@wagmi/core` 2.10.4. It does support EIP-6963 (injected-wallets README). Ruled out.

### 4.8 Coinbase OnchainKit

Dead: the [repository is archived](https://github.com/coinbase/onchainkit), its README says the packages "are deprecated and no longer maintained" and recommends "building directly with wagmi and viem", and 1.1.3 is deprecated on npm.

### 4.9 Dismissed quickly

- `@walletconnect/modal` 2.7.0 (2024-09-30): Apache-2.0 by field, deprecated on npm, repo archived.
- `@node-real/walletkit` 2.9.0 (MIT, `wagmi ^2`), `@0xsequence/connect` 5.4.12 (Apache-2.0, a hosted Sequence product), `@openfort/react`, `@funkit/connect`, `@turnkey/react-wallet-kit`, `@web3auth/modal`: either wagmi 2 only or tied to a vendor's hosted wallet.
- A community fork of the WalletConnect client under Apache, or an alternative public relay: none found. That is a search result, not proof of absence.

---

## 5. Recommendation (expanded)

**1. Custom dialog on `wagmi` 3, WalletConnect QR optional and pinned to 2.21.8.** It is the only option that satisfies all four requirements: no `@reown/*` in the lock file, a permissive tree (and it drops the ConsenSys-licensed `@metamask/sdk` that wagmi 2 forces in today), injected wallets and QR pairing both working, and wagmi on its current major. The app is unusually well placed for it: AppKit is confined to two files, the feature's hooks, Bridge and lazy loading are already AppKit-independent, and the toolkit has the dialog and QR pieces. Prefer route B from §2.5 (a small connector on `@walletconnect/universal-provider` 2.21.8) if route A's override proves awkward with Turbopack; route A is less code if it does not.

The accepted cost is a second, smaller freeze: six `@walletconnect/*` packages at their August 2025 versions, with the two overrides the repo already carries. That is a real improvement over today, where the freeze also covers the whole dialog and pins wagmi, but it is not an exit from Reown. The exit condition should be written down when this is decided: if the relay stops accepting the 2.21.8 client, or an advisory lands that an override cannot reach, fall to option 2.

**2. The same dialog without WalletConnect QR.** Fully permissive, no project ID, no Reown service, no frozen packages. It loses mobile wallets that connect by QR and hardware wallets that pair through a phone. This is the fallback, and it is also what an instance gets under option 1 when it sets no project ID.

**3. Stay on AppKit 1.7.20.** The current holding position. Nothing gets worse week to week, but nothing in the issue gets resolved.

Not recommended: RainbowKit (pin 2.2.10 if it is ever used, to stay off AGPL), ConnectKit, and every hosted kit.

---

## 6. Open questions and what was not verified

Decisions for a human:

1. **Is the frozen 2.21.8 line acceptable**, or should the dialog ship without QR? §8a of the Community License forbids using "older versions of the SDK to circumvent the terms applicable to new versions you choose to download or use". Staying on Apache-licensed versions without ever taking a newer one reads as outside that clause, but that is a legal reading, not a verified fact.
2. **Do Reown's service terms bind an instance that uses only Apache-licensed packages?** §2.1 of the Terms of Service makes use of the Services an agreement to the SDK License. Whether the thresholds then apply to a project that ships no AppKit code needs counsel, or a written answer from Reown.
3. **Which reading of "MAU" holds** for plain external-wallet connections: the license's or the FAQ's (§2.4).
4. **What replaces the wallet directory on mobile.** Deep-linking a `wc:` URI into a specific wallet app needs per-wallet link data that AppKit took from Reown's directory. Not researched.

Not verified in this session:

- That the relay will keep serving 2.21.8 clients. No statement from Reown was found either way.
- That route A builds: the pnpm removal override plus an unresolvable dynamic import under Turbopack. Needs a spike.
- That `@walletconnect/ethereum-provider` 2.21.8 works under `@wagmi/connectors` 8.2.5 at runtime; only the peer range (`^2.21.1`) was checked.
- Any candidate inside this app. No install, no build, no bundle measurement.
- Licenses of transitive packages beyond the `license` field, except where a row says "tarball".
- The outcome of wagmi's talks with WalletConnect about a relicense (last public word 2025-10-29).
- Why thirdweb pins 2.21.8, and the ownership changes implied by two redirects (`blocknative/web3-onboard` → `thirdweb-dev/web3-onboard`, `dynamic.xyz/pricing` → `fireblocks.com`); no announcement was read for either.
- Relay-specific terms: [walletconnect.com/terms](https://walletconnect.com/terms) (effective 2026-07-31) turned out to cover WalletConnect Pay only. The Reown Terms of Service and docs are the only relay conditions found.

Where sources conflict:

- RainbowKit and wagmi 3: a maintainer's "v3 is out" comment against the registry and `main` (§4.2). The registry wins.
- AppKit's last Apache release: [issue #7393](https://github.com/WalletConnect/walletconnect-monorepo/issues/7393) says "`@reown/appkit` 1.7.13 through 1.8.1 is Apache-2.0", which matches the manifest field; the 1.8.1 tarball ships the Reown Community License. The tarball wins: 1.8.0 is the last.
- MAU counting: license text against Reown's FAQ (§2.4).

---

## 7. Sources

Registry and tarball facts are from `https://registry.npmjs.org/<package>` and `npm pack`, 2026-12-02. External pages:

- The issue: <https://github.com/blockscout/frontend/issues/3966>; the Dynamic removal: <https://github.com/blockscout/frontend/pull/3899>
- Reown Community License: <https://github.com/reown-com/appkit/blob/main/LICENSE.md>
- WalletConnect Community License, its commit and PR: <https://github.com/WalletConnect/walletconnect-monorepo/blob/v2.0/LICENSE.md>, <https://github.com/WalletConnect/walletconnect-monorepo/commit/0239c6170c3c300a73fac76c730aaa5586671067>, <https://github.com/WalletConnect/walletconnect-monorepo/pull/6867>
- WalletConnect "License Update": <https://docs.walletconnect.com/license-update>
- Apache backport request: <https://github.com/WalletConnect/walletconnect-monorepo/issues/7393>
- Reown Terms of Service (effective 2026-07-27): <https://reown.com/terms-of-service>; relay and project ID: <https://docs.reown.com/cloud/relay>; Starter plan: <https://docs.reown.com/appkit/paid-plans/starter>; FAQ: <https://docs.reown.com/appkit/faq>
- WalletConnect terms (Pay only): <https://walletconnect.com/terms>
- WalletConnect specs and the archived relay: <https://github.com/WalletConnect/walletconnect-specs>, <https://github.com/WalletConnect/walletconnect-specs/blob/main/docs/specs/clients/core/pairing/pairing-uri.md>, <https://github.com/WalletConnect/relay>, <https://github.com/WalletConnect/modal>
- wagmi: connector docs <https://wagmi.sh/react/api/connectors/walletConnect> and <https://2.x.wagmi.sh/react/api/connectors/walletConnect>; warning commit <https://github.com/wevm/wagmi/commit/65cf1544d65bfb1fb830c405a371e8cd3c3fb73e>; license discussion <https://github.com/wevm/wagmi/discussions/4845>; optional peers <https://github.com/wevm/wagmi/pull/4857>; migration guide <https://wagmi.sh/react/guides/migrate-from-v2-to-v3>; Connect Wallet guide <https://wagmi.sh/react/guides/connect-wallet>; `createConfig` <https://wagmi.sh/react/api/createConfig>
- EIP-6963: <https://eips.ethereum.org/EIPS/eip-6963>
- RainbowKit: <https://github.com/rainbow-me/rainbowkit>, <https://github.com/rainbow-me/rainbowkit/issues/2626>, <https://github.com/rainbow-me/rainbowkit/pull/2591>, <https://rainbowkit.com/docs/installation>, <https://rainbowkit.com/docs/custom-connect-button>
- ConnectKit: <https://github.com/family/connectkit>, <https://github.com/family/connectkit/issues/473>, <https://family.co/docs/connectkit/getting-started>
- thirdweb: <https://github.com/thirdweb-dev/js>, <https://portal.thirdweb.com/react/v5/getting-started>, <https://thirdweb.com/pricing>
- Dynamic: <https://www.dynamic.xyz/docs/react/reference/quickstart>, <https://www.fireblocks.com/dynamic-pricing>
- Privy: <https://docs.privy.io/basics/react/setup>, <https://www.privy.io/pricing>
- Para: <https://docs.getpara.com/v2/react/quickstart>
- Web3-Onboard: <https://github.com/thirdweb-dev/web3-onboard>
- OnchainKit: <https://github.com/coinbase/onchainkit>
