import { useSyncExternalStore } from 'react';
import {
  isInstallDismissed,
  snoozeInstallBanner,
  permanentlyDismissInstallBanner,
} from '../lib/pwaDismiss';

const ENGAGEMENT_DELAY_MS = 30_000;

const detectStandalone = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true
  );
};

const detectIOS = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isTouchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return (/iphone|ipad|ipod/i.test(ua) && !window.MSStream) || isTouchMac;
};

// Shared module-level store so every install CTA observes the exact same single-use prompt event
let deferredPrompt = null;
let initialized = false;
let engagementTimer = null;

let snapshot = {
  ready: false,
  standalone: false,
  dismissed: false,
  ios: false,
  hasPrompt: false,
  fallbackToInstructions: false,
};

const listeners = new Set();

const emit = () => {
  snapshot = { ...snapshot };
  listeners.forEach((fn) => fn());
};

const updateSnapshot = (patch) => {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((fn) => fn());
};

const initStore = () => {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const standalone = detectStandalone();
  const dismissed = isInstallDismissed();
  const ios = detectIOS();

  snapshot = {
    ...snapshot,
    standalone,
    dismissed,
    ios,
  };

  if (standalone) return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    updateSnapshot({ hasPrompt: true, fallbackToInstructions: false });
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    permanentlyDismissInstallBanner();
    if (engagementTimer) {
      clearTimeout(engagementTimer);
      engagementTimer = null;
    }
    updateSnapshot({
      standalone: true,
      dismissed: true,
      hasPrompt: false,
      fallbackToInstructions: false,
    });
  });

  if (!dismissed) {
    engagementTimer = window.setTimeout(() => {
      engagementTimer = null;
      updateSnapshot({ ready: true });
    }, ENGAGEMENT_DELAY_MS);
  }
};

const subscribe = (listener) => {
  initStore();
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => {
  initStore();
  return snapshot;
};

const getServerSnapshot = () => snapshot;

export async function promptInstall() {
  const event = deferredPrompt;
  // Single-use: release immediately so no CTA can ever invoke a consumed event
  deferredPrompt = null;
  updateSnapshot({ hasPrompt: false });

  if (!event) {
    updateSnapshot({ fallbackToInstructions: true });
    return { outcome: 'unavailable' };
  }

  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice?.outcome === 'accepted') {
      permanentlyDismissInstallBanner();
      updateSnapshot({ dismissed: true, fallbackToInstructions: false });
    } else {
      snoozeInstallBanner(7);
      updateSnapshot({ dismissed: true, fallbackToInstructions: false });
    }
    return choice ?? { outcome: 'dismissed' };
  } catch {
    // prompt() can reject (e.g. NotAllowedError) — degrade gracefully to instructions
    updateSnapshot({ fallbackToInstructions: true });
    return { outcome: 'error' };
  }
}

export function snoozeInstall() {
  snoozeInstallBanner(7);
  updateSnapshot({ dismissed: true, fallbackToInstructions: false });
}

export function dismissInstallForever() {
  permanentlyDismissInstallBanner();
  updateSnapshot({ dismissed: true, fallbackToInstructions: false });
}

export function usePwaInstall() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const variant = state.fallbackToInstructions
    ? (state.ios ? 'ios' : 'manual')
    : state.hasPrompt
      ? 'chromium'
      : state.ios
        ? 'ios'
        : null;

  const visible =
    !state.standalone &&
    !state.dismissed &&
    state.ready &&
    variant !== null;

  return {
    visible,
    variant,
    isStandalone: state.standalone,
    isIOS: state.ios,
    canPrompt: state.hasPrompt,
    promptInstall,
    snooze: snoozeInstall,
    dismissForever: dismissInstallForever,
  };
}
