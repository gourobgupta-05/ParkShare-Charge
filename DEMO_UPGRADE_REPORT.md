# ParkShare & Charge — Demo Upgrade Report

Branch: `dev` · Prepared 2026-12-08 · Status: **all changes uncommitted, awaiting review**

This upgrade turns features that were mocked or only partly wired into working ones, using free services only. Every external provider is still chosen by environment variables and falls back to its working mock or simulator when keys are empty, so the app runs locally with no accounts at all.

Phase 6 (an external IoT device simulator) was skipped at the owner's request. The in-process charging simulator is unchanged.

---

## At a glance

| Phase | What it delivers | New endpoints | New env vars | New deps |
|---|---|---|---|---|
| 0 | Baseline audit | — | — | — |
| — | Mapbox fallback fix | — | — | — |
| 1 | Billing by actual kWh delivered | 2 | — | — |
| 2 | Load-shedding simulation + backup power | 3 | `IOT_OUTAGE_PROBABILITY` (optional) | — |
| 3 | Live booking status + notification inbox | 4 | — | — |
| 4 | Real push notifications (Firebase, free Spark plan) | — | 7 × `NEXT_PUBLIC_FIREBASE_*` (Vercel), 3 × `FIREBASE_*` + `PUSH_PROVIDER` (Render) | `firebase` (frontend) |
| 5 | Production refuses unsafe secrets | — | `CHAT_ENCRYPTION_KEY_PREVIOUS` (optional); `QR_PASS_SECRET` and `CHAT_ENCRYPTION_KEY` now required in production | — |

- **Endpoints:** 117 → 126. Nine were added; none were removed or renamed.
- **Pages:** one new page, `/notifications`.
- **Conventions kept:**
  - Money is in integer poisha, and it is divided only in `utils/money.js`.
  - Times are Asia/Dhaka.
  - Every new endpoint authenticates and checks the caller's role or ownership.
  - Money moves inside ACID transactions.
  - The ledger is append-only: corrections are new entries, never edits.
  - The UI uses design tokens, not hex colours.
  - Every new UI string is in both `en.json` and `bn.json`.
- **Checks after every phase:**
  - `npm run lint -w frontend` reports no issues.
  - `npm run check:tokens` finds no violations.
  - `npm run build -w frontend` succeeds.

---

## Mapbox fallback (before Phase 1)

If a Mapbox Directions request fails for any reason (bad token, quota, network), the error is logged and the simulated route is returned instead. A route request therefore never fails just because Mapbox is down.

- `backend/modules/navigation/providers/index.js`: new `routeWithFallback()`.
- `backend/modules/navigation/navigation.service.js`: the start-route and ETA requests both use it.

---

## Phase 1 — Billing by actual energy delivered

**Before:** the driver paid the estimate made at booking time.

**Now:** when charging stops, at checkout or at settlement, the bill is recalculated from the meter readings.

- **Rates:** each kWh is billed at the rate (BERC slab) in force when that reading was taken. Off-peak, peak and normal periods are split by real timestamps.
- **Driver paid too much:** the difference goes back to their wallet as a compensating REFUND ledger entry.
- **Driver owes more:** the extra comes from their wallet. If the wallet can't cover it, the remainder is recorded as owed energy, and the driver can't make new bookings until they pay it from the booking page.
- **Billed once only:** a unique adjustment record per booking means repeated or concurrent calls still bill once.
- **Late payments:** if the driver pays what's owed after the host was already settled, the host's share and the platform commission are paid out in a separate `ADJUSTMENT` payout batch.
- **Invoices:** the invoice and PDF show the metered kWh and the original estimate side by side.
- **Booking page:** a new card shows estimated vs metered kWh, the amount held vs the final amount, and any refund, extra charge or amount owed. If money is owed, the driver gets a Pay button.

**New endpoints:**
- `GET /api/tariff/metering/:bookingId`: the driver, host or an admin of that booking.
- `POST /api/tariff/metering/:bookingId/pay-outstanding`: the driver of that booking, or an admin.

**Files:**
- **New:**
  - `backend/modules/tariff/energyAdjustment.model.js`
  - `backend/modules/tariff/meteredBilling.service.js`
  - `frontend/src/features/tariff/components/MeteredBillingCard.jsx`
- **Changed:**
  - `backend/modules/tariff/tariff.service.js`, `tariff.controller.js`, `tariff.routes.js`
  - `backend/modules/iot-grid/powerSimulator.worker.js`
  - `backend/modules/payout/settlement.transaction.js`, `payout.service.js`, `payoutBatch.model.js`
  - `backend/modules/calendar/calendar.service.js`
  - `backend/modules/invoices/invoice.service.js`, `invoice.model.js`, `pdfRenderer.service.js`
  - `backend/models/Booking.js`, `Driver.js`
  - `frontend/src/features/tariff/api/tariff.api.js`
  - `frontend/src/features/iot-grid/components/ChargingSessionPanel.jsx`
  - `frontend/src/features/invoices/components/InvoicePreview.jsx`
  - `frontend/src/app/bookings/[id]/page.js`
  - both locale files

---

## Phase 2 — Load-shedding simulation and backup power

- **Simulate a grid outage:** the driver, host or an admin can do this from the live charging panel.
  - **Space without backup:** charging pauses, kWh stops counting, and charging can't be restarted until power returns.
  - **Space with IPS or generator backup:** charging carries on. Readings are tagged as running on backup, and the voltage drops slightly.
  - Either way, both parties get a notification and a live banner over the charging chart.
- **Restore power:**
  - Charging resumes with a fresh ramp-up.
  - A session the user paused themselves stays paused.
  - Every outage is kept in the session's history.
  - Only energy actually delivered is billed, through Phase 1.
- **Hosts:** they mark a space as having backup power (IPS or generator) when creating it, and can switch it on or off later.
- **Search:** results can be filtered by **Backup power**, and a badge shows on the result cards and the space page.
- **Optional random outages:** `IOT_OUTAGE_PROBABILITY` (default 0, so demos are repeatable).

**New endpoints:**
- `POST /api/iot/sessions/:sessionId/outage`: the driver, host or an admin of that session.
- `POST /api/iot/sessions/:sessionId/restore`: the same people.
- `PATCH /api/host-verification/spaces/:propertyId/backup-power`: the host who owns the space, or an admin.
- **Existing endpoints that gained a filter:** `GET /api/geo/search` and `GET /api/filter/properties` accept `backupPower=true`.

**Files:**
- **New:** `backend/modules/iot-grid/gridOutage.service.js`
- **Changed:**
  - `backend/models/Session.js`, `Property.js`
  - `backend/shared/constants.js` and its frontend mirror `frontend/src/lib/constants.js` (new `iot:grid` event)
  - `backend/modules/iot-grid/powerSimulator.worker.js`, `iot.service.js`, `iot.controller.js`, `iotGrid.routes.js`
  - `backend/modules/iot-grid/powerReading.model.js` (stores `powerSource`; added after the local end-to-end run found the tag was being dropped on save)
  - `backend/modules/host-verification/hostVerification.service.js`, `.controller.js`, `.routes.js`
  - `backend/modules/geo-search/geoSearch.validator.js`, `geoPipeline.builder.js`
  - `backend/modules/property-filter/propertyFilter.service.js`, `.validator.js`
  - `frontend/src/features/iot-grid/hooks/useIotSocket.js`, `components/ChargingSessionPanel.jsx`, `api/iot.api.js`
  - `frontend/src/features/host-verification/components/SpaceProvisionForm.jsx`, `api/hostVerification.api.js`
  - `frontend/src/app/host/spaces/page.js`
  - `frontend/src/features/property-filter/components/FilterBar.jsx`
  - `frontend/src/features/geo-search/hooks/useGeoSearch.js`, `components/SlotCard.jsx`
  - `frontend/src/app/search/page.js`, `frontend/src/app/space/[spaceId]/page.js`
  - `backend/.env.example`
  - both locale files

---

## Phase 3 — Live booking status and notification inbox

- **Live booking status:**
  - Every booking status change sends `booking:status_changed` to the driver and the host.
  - The booking page and the bookings list update in place, with no reload.
  - Changes made inside a database transaction are announced only after the transaction commits, never for an aborted or retried attempt.
- **Notification inbox for all roles:**
  - A bell with an unread count sits in the menu.
  - It opens the `/notifications` page: All and Unread tabs, "Mark all as read", paging, and each item links to its booking.
  - The count stays in sync across tabs.
- **Live delivery:** every notification is also pushed to the user's open tabs (`notification:push`).
- **New notifications:**
  - **Booking:** confirmed (driver) and "New booking" (host); driver on the way (host); cancelled; expired; dispute opened.
  - **Payment:** refund to wallet, with the amount.
  - **Chat:** one entry per conversation that counts up. The message text is never copied, because chat is encrypted at rest and notifications aren't.
- **Already sent and now live:** penalty, outage, metered billing and verification notifications.
- **Bangla:** the new notifications, plus the outage and billing ones, display in Bangla when the app is set to Bangla.
- **Sign-out fix:** the realtime connection now closes when the account changes or signs out, so the next user on the same browser never receives the previous user's events.

**New endpoints** (sign-in required; a user only ever sees their own notifications):
- `GET /api/notifications`: paged; supports `?unread=true` and `?type=`.
- `GET /api/notifications/unread-count`
- `PATCH /api/notifications/:id/read`
- `POST /api/notifications/read-all`

**Files:**
- **New:**
  - `backend/modules/notifications/`: `userChannel.js`, `bookingEvents.js`, `notification.service.js`, `notification.controller.js`, `notification.routes.js`
  - `frontend/src/features/notifications/`: api, `useUserChannel`, `useUnreadCount`, `NotificationBell`, `NotificationItem`
  - `frontend/src/app/notifications/page.js`
- **Changed:**
  - `backend/models/Booking.js` (status hooks)
  - `backend/routes/index.js`
  - `backend/modules/penalty/notify.service.js`
  - `backend/modules/chat/chat.service.js`
  - `backend/modules/escrow/refund.service.js`
  - `backend/modules/iot-grid/gridOutage.service.js`, `backend/modules/tariff/meteredBilling.service.js` (translation keys)
  - `frontend/src/components/Navbar.jsx`, `AppShell.jsx`
  - `frontend/src/app/bookings/page.js`, `frontend/src/app/bookings/[id]/page.js`
  - both locale files

---

## Phase 4 — Real push notifications (Firebase Cloud Messaging, free)

- **Profile → Push toggle:**
  - Turning it on asks the browser for permission, registers this device and saves the preference.
  - Turning it off removes this device from Firebase and from the account.
  - A status line says whether push is not set up, blocked by the browser, or on for this browser.
  - Nothing is requested when a page loads.
- **Sign-out:** removes this browser's push token, so a shared computer stops receiving the previous user's pushes.
- **Service worker:**
  - It reads the public Firebase web config passed in when it's registered, so no file needs hand-editing.
  - It doesn't show background alerts twice.
  - Tapping a notification only opens pages on this site.
- **Backend:**
  - **Bug fix:** previously any "invalid argument" reply from Firebase deleted the device token, so a single malformed message could wipe every user's devices. Now a token is deleted only when Firebase says it's gone or invalid.
  - The tap-through link is sent only when `CLIENT_URL` is HTTPS.
  - Push tokens are checked for type and length, can be removed, and are capped at 10 devices per user.
- **Unchanged:** the user's push preference is still respected, and with any Firebase value empty the mock provider is used. In-app notifications always work.
- **Secrets hygiene:** `.gitignore` now blocks service-account JSON files (`*-firebase-adminsdk-*.json`, `service-account*.json` and similar). None are tracked.
- **New dependency:** `firebase@13.4.0` in the frontend workspace (approved). It loads only when a user turns push on.

**Endpoints:** no new ones. `PATCH /api/profile/preferences` also accepts `removeFcmToken`, and `POST /api/auth/logout` now receives this browser's `fcmToken`.

**Files:**
- **New:**
  - `frontend/src/features/notifications/components/PushStatus.jsx`
  - `frontend/public/icons/notification-icon.svg`
- **Changed:**
  - `frontend/public/firebase-messaging-sw.js`
  - `frontend/src/features/penalty/hooks/usePushToken.js`
  - `frontend/src/app/profile/page.js`
  - `frontend/src/context/AuthContext.js`
  - `backend/controllers/auth.controller.js`
  - `backend/modules/penalty/providers/firebase.push.provider.js`
  - `.gitignore`, `backend/.env.example`, `frontend/.env.local.example`
  - `frontend/package.json`, `package-lock.json`
  - both locale files

---

## Phase 5 — Secrets hardening

- **Startup check:** with `NODE_ENV=production`, the API refuses to start unless `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `QR_PASS_SECRET` and `CHAT_ENCRYPTION_KEY` meet all of these:
  - each is set and at least 32 characters;
  - none is a placeholder or the built-in development key;
  - all four are different from each other.
  - It prints the secret names only, never values.
- **Development is unchanged:** the QR secret falls back to the access secret, and chat falls back to a built-in key.
- **New command:** `npm run check:secrets -w backend` checks your `.env` as if it were production.
- **Production warnings (it still starts):** `CLIENT_URL` or `CORS_ORIGINS` pointing at localhost, or `PUSH_PROVIDER=firebase` with missing Firebase keys.
- **Chat key rotation without losing history:** `CHAT_ENCRYPTION_KEY_PREVIOUS` holds old keys that are used only to read old messages. `DEV_DEFAULT` stands for the built-in development key.
- **Login tokens:**
  - A refresh token or a QR entry pass is never accepted as a login token, even if secrets are shared.
  - Tokens without a signature ("none" algorithm) are rejected.

**Files:**
- **New:**
  - `backend/config/secrets.js`
  - `backend/scripts/check-secrets.js`
- **Changed:**
  - `backend/config/env.js` (one call)
  - `backend/utils/token.js`
  - `backend/modules/chat/messageCrypto.util.js`
  - `backend/.env.example`
  - `backend/package.json`

---

## Environment variables

### Render (backend, secret)

**Required before deploying this version:**

| Variable | Value / format | Notes |
|---|---|---|
| `NODE_ENV` | `production` | The secrets check only runs when this is set. It also turns off request logs, stack traces and debug output. |
| `JWT_ACCESS_SECRET` | 64 random characters (32 minimum) | Probably already set. Keep it if it passes `check:secrets`. Changing it signs everyone out once. |
| `JWT_REFRESH_SECRET` | 64 random characters, different from the others | Same as above. |
| `QR_PASS_SECRET` | 64 random characters, different | **New in production.** |
| `CHAT_ENCRYPTION_KEY` | 64 random characters, different | **New in production**, unless a strong one is already set. In that case keep it unchanged. |

Generate each value separately on your own machine:

```
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

**Recommended or optional:**

| Variable | Value | When |
|---|---|---|
| `CHAT_ENCRYPTION_KEY_PREVIOUS` | `DEV_DEFAULT`, plus any old keys, comma-separated | Set `DEV_DEFAULT` if production had no chat key until now, so existing chats stay readable. |
| `CLIENT_URL` | your Vercel `https://…` address | Already used for CORS and links; Firebase tap-through links need it to be HTTPS. |
| `CORS_ORIGINS` | your Vercel `https://…` address | Already used. |
| `PUSH_PROVIDER` | `firebase` | Only when the three `FIREBASE_*` values are set. |
| `FIREBASE_PROJECT_ID` | `project_id` from the service-account JSON | Push. |
| `FIREBASE_CLIENT_EMAIL` | `client_email` from the JSON | Push. |
| `FIREBASE_PRIVATE_KEY` | `private_key` from the JSON, whole, keeping the `\n` sequences | Push. Secret. |
| `IOT_OUTAGE_PROBABILITY` | `0` (default) to `0.01` | Random load-shedding during charging. Leave it at 0 for demos. |
| `MAPBOX_SERVER_TOKEN` | Mapbox token | Already set on Render. Real routing, with the simulated route as fallback. |

### Vercel (frontend, public by design)

| Variable | Source |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase console → Project settings → General → Your apps → Web app config |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | Firebase console → Project settings → Cloud Messaging → Web Push certificates → public key |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Already set on Vercel |

Never put `FIREBASE_PRIVATE_KEY` or any service-account value in Vercel or in the frontend.

### Local (`backend/.env`, `frontend/.env.local`)

Nothing new is required. With every new variable empty, the app runs exactly as the demo needs: mock push, simulated router and in-app notifications. Run `npm run check:secrets -w backend` to see what production would refuse.

---

## Free setup: Firebase push (about 10 minutes)

1. Go to https://console.firebase.google.com, choose **Add project** and name it. Analytics can stay off. It starts on the free Spark plan.
2. In **Project settings → General → Your apps**, click the Web (`</>`) icon and register the app. Copy the six config values into Vercel.
3. In **Project settings → Cloud Messaging → Web Push certificates**, click **Generate key pair** and copy the public key into Vercel as `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.
4. In **Project settings → Service accounts**, click **Generate new private key**, which downloads a JSON file. Copy `project_id`, `client_email` and `private_key` into Render, set `PUSH_PROVIDER=firebase`, then delete the JSON file. Never commit it.
5. Redeploy both Render and Vercel (see below).
6. On the live site, go to **Profile**, turn on **Push** and allow notifications. Pushes need HTTPS and work in Chrome, Edge and Firefox. On iPhone, Safari only supports them when the site is added to the home screen.

---

## Manual steps after merging

1. **Render:** add the required secrets above, plus `CHAT_ENCRYPTION_KEY_PREVIOUS=DEV_DEFAULT` if production had no chat key, then click **Manual Deploy**.
   - If a secret is wrong, the deploy log shows "Refusing to start" with the names, and the previous version keeps running.
2. **Vercel:** add the `NEXT_PUBLIC_FIREBASE_*` values if you're enabling push, then redeploy. `NEXT_PUBLIC_*` values are only read at build time, so an old build won't see them.
3. **Smoke test:** sign in as a driver and as a host in two browsers. Book and pay: both bells should update, and the host should see the booking change live. Start charging and simulate load-shedding; stop charging and check the metered bill card.

## Effect of key changes on existing data

- **Chat messages (`CHAT_ENCRYPTION_KEY`):**
  - Messages written under the built-in development key stay readable only if `CHAT_ENCRYPTION_KEY_PREVIOUS` includes `DEV_DEFAULT`. Otherwise they show "[message could not be decrypted]".
  - Nothing is deleted, and adding the setting later restores them.
  - New messages always use the new key.
  - Messages under the development key were never really protected, because that key is in the source code.
- **QR entry passes (`QR_PASS_SECRET`):** passes last 15 minutes and aren't stored. A pass issued just before the redeploy fails to scan; the driver refreshes it on the booking page.
- **JWT secrets (only if replaced):** everyone is signed out once and logs in again. No data is lost.

---

## Safe wording for the demo

### Now honestly claimable

- **Billing by actual use:** charging is billed by the actual kWh delivered, at the BERC time-of-use rate in force when the energy was delivered. Overpayments are refunded automatically, and every correction is an append-only ledger entry.
- **Maps and routing:** live map, with Mapbox routing and live ETA when the token is configured, and an automatic simulated route if Mapbox fails.
- **Load-shedding resilience:** simulated load-shedding pauses and resumes charging automatically. Spaces with IPS or generator backup keep charging, and drivers can search for spaces with backup power.
- **Realtime updates:** booking status and notifications update live across devices, with an in-app inbox for every role.
- **Push notifications:** browser push through Firebase Cloud Messaging, when Firebase is configured on the deployment.
- **Secure configuration:** production refuses to start with missing, weak or shared secrets.
- **Encryption at rest:** chat messages are encrypted at rest (AES-256-GCM), and phone numbers and emails are hidden in chat.

### Still must NOT claim

- **Live bKash payments:** payments are sandbox or simulated.
- **SMS or OTP delivery:** SMS is mocked.
- **Licence-plate recognition:** entry uses a signed QR pass instead.
- **Real payouts to hosts' bank or mobile wallets:** payouts are ledger entries only.
- **OCPP or real charger hardware:** charging telemetry is simulated.
- **End-to-end encrypted chat:** chat is encrypted at rest; the server holds the key.
- **Push on a deployment without Firebase configured:** there it is the mock, plus in-app notifications.

---

## Verification summary

Test scripts were run locally against the `parkshare_dev` database and removed all their test data afterwards. They live in a temporary folder and are not part of the repository.

| Suite | Result |
|---|---|
| Phase 1: metered billing, ledger balance, idempotency, late payment | 28 / 28 |
| Phase 2: outage, backup, restore, search filter, permissions | 25 / 25 |
| Phase 3: live events, transaction safety, inbox endpoints, chat collapsing | 36 / 36 |
| Phase 4: token rules, Firebase payload, token pruning, opt-out, mock fallback (Google endpoints stubbed) | 20 / 20 |
| Phase 5: production refusal cases, unchanged development behaviour, chat key rotation, token confusion | 22 / 22 |
| **End-to-end smoke test against the running dev servers** (real logins, HTTP and sockets): registration, host verification, booking, double-booking rejection, JAMUNA20, mock top-up, escrow, check-in, charging, outage on backup + restore, metered refund, 12/88 settlement, invoice and PDF, inbox, live events | 76 / 76 |

Every earlier suite was re-run after each later phase and still passed.

**Found by the end-to-end run and fixed:** readings taken during a simulated outage carried `powerSource: BACKUP` on the live socket stream, but the tag was dropped when they were saved, because the reading schema had no such field. Stored readings now keep it, and the Phase 2 suite asserts this (26 / 26).

**Open finding, not changed:** the escrow hold charges whatever price is stored on the booking. The web app re-prices right after a promo is applied, so the UI always charges the discounted amount. A client that calls `/promo/apply` and then `/escrow/hold` without re-pricing would be charged the full price. Suggested fix: have the promo service re-price the booking itself after applying or removing a code.

**Not verified:**
- push delivery against a real Firebase project (no keys available);
- screenshots of the new UI in a running browser.

### Files marked "do not edit" that were changed

These need the usual team sign-off:
- `backend/models/Booking.js`, `Session.js`, `Property.js`, `Driver.js`: fields or hooks added only.
- `backend/shared/constants.js` and `frontend/src/lib/constants.js`: the new `iot:grid` event, changed together.
- `backend/routes/index.js`: one mount line.
- `backend/config/env.js`: one call to the secrets check.
- `backend/utils/token.js`: stricter access-token verification.
- `frontend/src/components/Navbar.jsx`: the bell.
