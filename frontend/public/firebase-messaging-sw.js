/**
 * FIREBASE MESSAGING SERVICE WORKER — OWNER: S. Moontaha Rahman [SMR]
 *
 * Receives push notifications while the app is closed or backgrounded.
 *
 * A service worker cannot read process.env (it is a static file, not part of
 * the Next.js build). So usePushToken registers it as
 *   /firebase-messaging-sw.js?config=<url-encoded JSON>
 * carrying ONLY the public NEXT_PUBLIC_FIREBASE_* web config, which the browser
 * already sees by design. Never put a service-account key here: that stays on
 * the backend (Render).
 *
 * No config in the URL → the worker no-ops and in-app notifications continue.
 */
/* eslint-disable no-undef */

// Keep in step with the `firebase` version in frontend/package.json.
const FIREBASE_VERSION = '13.4.0';

function readConfig() {
  try {
    const raw = new URL(self.location.href).searchParams.get('config');
    const parsed = raw ? JSON.parse(raw) : {};
    const pick = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
    return Object.fromEntries(pick.map((k) => [k, typeof parsed[k] === 'string' ? parsed[k] : '']));
  } catch {
    return {};
  }
}

const FIREBASE_CONFIG = readConfig();

if (FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.messagingSenderId) {
  importScripts(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app-compat.js`);
  importScripts(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-messaging-compat.js`);

  firebase.initializeApp(FIREBASE_CONFIG);
  const messaging = firebase.messaging();

  // Messages that carry a `notification` block are displayed by the Firebase
  // SDK itself; showing them here as well would pop up every alert twice.
  // Only data-only messages are drawn by hand.
  messaging.onBackgroundMessage((payload) => {
    if (payload.notification) return;
    const data = payload.data || {};

    self.registration.showNotification(data.title || 'ParkShare & Charge', {
      body: data.body || '',
      icon: '/icons/notification-icon.svg',
      tag: data.notificationId || data.type || 'parkshare',
      data,
      // A penalty alert must not be dismissed without being seen.
      requireInteraction: data.type === 'PENALTY',
    });
  });
}

/**
 * Tapping a notification opens the relevant screen. Firebase handles its own
 * notifications when the message carried an absolute fcmOptions.link; this
 * covers the rest (local http dev, data-only messages) using data.deepLink.
 */
self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {};
  const fcm = data.FCM_MSG;
  if (fcm?.fcmOptions?.link) return; // the SDK's own click handler opens it

  event.notification.close();
  const raw = data.deepLink || fcm?.data?.deepLink || '/';
  // Same-origin paths only: never open an arbitrary URL from a push payload.
  const link = new URL(raw.startsWith('/') && !raw.startsWith('//') ? raw : '/', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === link && 'focus' in client) return client.focus();
      }
      return self.clients.openWindow ? self.clients.openWindow(link) : undefined;
    })
  );
});
