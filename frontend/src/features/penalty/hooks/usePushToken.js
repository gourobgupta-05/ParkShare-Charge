'use client';
/**
 * usePushToken — OWNER: S. Moontaha Rahman [SMR]
 *
 * Registers the browser for Firebase Cloud Messaging and sends the token to
 * the backend, which stores it on user.fcmTokens.
 *
 * Every step degrades rather than throws:
 *   - no NEXT_PUBLIC_FIREBASE_* config  → returns unsupported, app unaffected
 *   - permission denied                 → in-app notifications still work
 *   - service worker unavailable        → same
 *
 * That matters because penalty alerts are also written to the Notification
 * collection, so the bell icon shows them whether or not push ever succeeds.
 */
import { useCallback, useEffect, useState } from 'react';
import api from '@/lib/api';

const CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
const isConfigured = Boolean(CONFIG.apiKey && CONFIG.projectId && CONFIG.messagingSenderId && CONFIG.appId && VAPID_KEY);

/** This browser's token, so sign-out and "turn off" can remove exactly it. */
export const PUSH_TOKEN_STORAGE_KEY = 'ps.fcmToken';
const readStored = () => {
  try { return window.localStorage.getItem(PUSH_TOKEN_STORAGE_KEY); } catch { return null; }
};
const writeStored = (v) => {
  try {
    if (v) window.localStorage.setItem(PUSH_TOKEN_STORAGE_KEY, v);
    else window.localStorage.removeItem(PUSH_TOKEN_STORAGE_KEY);
  } catch { /* private mode: fine */ }
};

/** The worker is a static file, so it gets the PUBLIC web config in its URL. */
const swUrl = () => `/firebase-messaging-sw.js?config=${encodeURIComponent(JSON.stringify(CONFIG))}`;

async function getMessagingInstance() {
  // Firebase SDK is loaded on demand — it is never part of the main bundle.
  const { initializeApp, getApps } = await import('firebase/app');
  const messagingMod = await import('firebase/messaging');
  if (!(await messagingMod.isSupported())) return { messagingMod, messaging: null };
  const app = getApps().length ? getApps()[0] : initializeApp(CONFIG);
  return { messagingMod, messaging: messagingMod.getMessaging(app) };
}

/**
 * Error codes (translate in the UI as profile.pushErrors.<code>):
 *   NOT_CONFIGURED · UNSUPPORTED · BLOCKED · NO_TOKEN · FAILED
 */
export default function usePushToken() {
  const [permission, setPermission] = useState('default');
  const [token, setToken] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('Notification' in window) setPermission(Notification.permission);
    setToken(readStored());
  }, []);

  const register = useCallback(async () => {
    if (!isConfigured) { setError('NOT_CONFIGURED'); return null; }
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window)) {
      setError('UNSUPPORTED');
      return null;
    }

    setIsBusy(true);
    setError(null);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted') { setError('BLOCKED'); return null; }

      const registration = await navigator.serviceWorker.register(swUrl());
      const { messagingMod, messaging } = await getMessagingInstance();
      if (!messaging) { setError('UNSUPPORTED'); return null; }

      const fcmToken = await messagingMod.getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: registration,
      });
      if (!fcmToken) { setError('NO_TOKEN'); return null; }

      // The shared profile endpoint stores it on user.fcmTokens. If this
      // browser had an older token, swap it out in the same call.
      const previous = readStored();
      await api.patch('/profile/preferences', {
        fcmToken,
        ...(previous && previous !== fcmToken ? { removeFcmToken: previous } : {}),
      });
      writeStored(fcmToken);
      setToken(fcmToken);
      return fcmToken;
    } catch {
      setError('FAILED');
      return null;
    } finally {
      setIsBusy(false);
    }
  }, []);

  /** Stop pushes to THIS browser: remove the token from Firebase and the account. */
  const unregister = useCallback(async () => {
    const stored = readStored();
    setIsBusy(true);
    setError(null);
    try {
      if (stored) await api.patch('/profile/preferences', { removeFcmToken: stored });
      if (isConfigured && stored) {
        const { messagingMod, messaging } = await getMessagingInstance().catch(() => ({}));
        if (messaging) await messagingMod.deleteToken(messaging).catch(() => {});
      }
      writeStored(null);
      setToken(null);
      return true;
    } catch {
      setError('FAILED');
      return false;
    } finally {
      setIsBusy(false);
    }
  }, []);

  return { isConfigured, permission, token, isBusy, error, register, unregister };
}
