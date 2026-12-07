// Safe localStorage dismiss policy for PWA install prompts.
// Supports 7-day snooze ({ until }) and permanent dismiss ({ permanent: true }),
// backward-compatible with legacy '1' flag and safe in iOS Private Browsing.

const DISMISS_KEY = 'getqr-install-dismissed';
const DEFAULT_SNOOZE_DAYS = 7;

export function readDismissRecord() {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return null;
    if (raw === '1') return { permanent: true };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
    return null;
  } catch {
    return null;
  }
}

export function isInstallDismissed() {
  const rec = readDismissRecord();
  if (!rec) return false;
  if (rec.permanent === true) return true;
  if (typeof rec.until === 'number' && Date.now() < rec.until) return true;
  return false;
}

export function snoozeInstallBanner(days = DEFAULT_SNOOZE_DAYS) {
  try {
    const until = Date.now() + days * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(DISMISS_KEY, JSON.stringify({ until }));
  } catch {
    // Ignore storage errors (e.g. Safari private mode / quota)
  }
}

export function permanentlyDismissInstallBanner() {
  try {
    window.localStorage.setItem(DISMISS_KEY, JSON.stringify({ permanent: true }));
  } catch {
    // Ignore storage errors
  }
}
