# Phase 3 review and verification

22 December 2026 · Windows · iOS target

## Phase 2 recheck

A fresh loopback PostgreSQL 19 cluster on port 59723 received the four existing migrations and synthetic fixtures. The original 44 API tests passed. Review covered route guards, JWT validation, session lookup, atomic refresh and reuse handling, owner filters on writes, raw To-Do queries and parent-scoped occurrence operations.

The previous single-device logout handler inferred scope by comparing the literal path with /logout. A trailing slash matched the route but selected all sessions. Each route now supplies its scope explicitly. JWT verification also enforces the configured maximum age. New integration tests cover single-device logout with a trailing slash, rejection of mismatched session owners and invalid JWT claims, and same-identity recovery. The latter requires a fresh nonce and Apple proof and revokes the previous iOS session within the transaction. No critical unresolved backend finding was identified in this review. The existing production route guard remains enabled.

## Phase 3 behavior

- iOS requires PIN setup after successful Apple authentication. The local account is shown only after the user confirms the PIN and storage succeeds. Use Settings → Account → Change PIN to verify the current PIN and enter a replacement twice. To switch accounts, log out and sign in again.
- PIN verification derives a 256-bit key with PBKDF2-HMAC-SHA256, 600,000 iterations and a fresh 32-byte random salt. Expo Crypto authenticates and decrypts the refresh credential with AES-GCM. Associated data includes the API origin, installation, user and session. No plaintext PIN or access JWT is written to storage. See [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [Expo Crypto](https://docs.expo.dev/versions/latest/sdk/crypto/).
- The encrypted refresh credential and retry state share one versioned iOS SecureStore item with WHEN_UNLOCKED_THIS_DEVICE_ONLY accessibility. A non-secret marker in the app document directory detects missing or mismatched installation state. Stale Keychain state is removed before another login. [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) documents iOS persistence across reinstall.
- Failed attempts are recorded before verification. Failures five through nine impose delays of 30 seconds, 1 minute, 5 minutes, 15 minutes and 30 minutes. Ten requires Apple recovery. Delays depend on the local clock. The hard limit is count-based. These controls assume an intact device and Keychain.
- Cold launch requires both PIN verification and a successful online refresh. The rotated credential must be saved before access. An interrupted rotation may require fresh Apple sign-in. Failed network logout does not confirm revocation. Retry it online. A successful logout clears the local credential and removes the account view. Expo Web keeps its existing synthetic account and cookie workflow.
- A reset requires fresh Apple proof for the stored account. The old device session is revoked during authentication, before PIN confirmation. If interrupted, repeat recovery. No profile email, PIN or local success authorizes a server session.

## Tests and limits

| Check | Result |
| --- | --- |
| API tests including isolated PostgreSQL | 47 passed |
| Mobile tests including live Axios CRUD and recurrence | 41 passed |
| Speech engine pytest | 5 passed, exit 0 with recurring Windows access-violation diagnostics |
| Workspace typecheck, ESLint, API build | Passed |
| Expo iOS JavaScript and web exports | Bundled. Metro reported file-based fallback for @noble/hashes/crypto.js. |
| Real Apple, Keychain and physical iPhone | Pending |

PIN tests exercise real PBKDF2 and a Node AES-GCM adapter with simulated storage. Session tests mock HTTP and storage. Apple tests use synthetic RSA signatures and a local test key resolver. The isolated cluster was stopped. No existing database was migrated. No lifecycle rules, tabs or voice features were redesigned.

Before release, verify on a signed iPhone with a configured Apple audience and HTTPS backend. Check cold launch, biometric-independent PIN entry, recovery with matching and different Apple accounts, force-quit during delays and rotation, offline behavior, logout, device backup/restore and reinstall, Tamil layout, VoiceOver and derivation time on older hardware. The six-digit space is limited. Device compromise, restored marker files and local clock changes are outside the automated guarantees. A signed build must also verify actual native Keychain accessibility and SecureStore error handling. Background locking, app-switcher privacy, native modal coverage, notification privacy and biometrics remain later phases.

## Changed files

New files under apps/mobile include src/features/security/{pin.ts, vault.ts, vault.ios.ts, PinScreen.tsx} and tests/{pin.test.ts, pin-session.test.ts}. This report is new.

Updated files under apps/mobile include package.json, src/features/auth/Gate.tsx, src/features/settings/screens/SettingsScreen.tsx and src/services/api/{client.ts, session.ts}. API updates are in src/modules/auth/{session.ts, routes.ts} and tests/integration/auth.test.ts. The workspace pnpm-lock.yaml records expo-crypto and @noble/hashes. No Phase 3 schema changes were necessary.
