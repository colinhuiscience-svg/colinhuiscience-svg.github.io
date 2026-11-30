const PREVIEW_TOKEN_KEY = "manus-cookie";
const AUTH_EVENT_KEY = "sky.auth-event";
const AUTH_CHANNEL_NAME = "sky-auth";
const CHECKOUT_ATTEMPT_PREFIX = "sky_checkout_attempt_";
const CHECKOUT_ATTEMPT_TTL_MS = 10 * 60 * 1000;

type CheckoutAttempt = { id: string; createdAt: number };

export function clearPreviewSessionToken() {
  try {
    sessionStorage.removeItem(PREVIEW_TOKEN_KEY);
  } catch {
    // sessionStorage can be denied in private browsing or restricted WebViews.
  }
}

export function broadcastLogout() {
  clearPreviewSessionToken();
  try {
    localStorage.setItem(AUTH_EVENT_KEY, String(Date.now()));
  } catch {
    // BroadcastChannel below still covers browsers without writable localStorage.
  }
  try {
    const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channel.postMessage("logout");
    channel.close();
  } catch {
    // BroadcastChannel is unavailable in some older or restricted browsers.
  }
}

export function listenForLogout(onLogout: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === AUTH_EVENT_KEY) onLogout();
  };
  window.addEventListener("storage", onStorage);

  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channel.addEventListener("message", event => {
      if (event.data === "logout") onLogout();
    });
  } catch {
    // BroadcastChannel is optional; the storage event remains available.
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    channel?.close();
  };
}

function storageKey(productId: string) {
  return `${CHECKOUT_ATTEMPT_PREFIX}${productId}`;
}

function readAttempt(storage: Storage, key: string) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckoutAttempt>;
    if (typeof parsed.id !== "string" || typeof parsed.createdAt !== "number") return null;
    return Date.now() - parsed.createdAt < CHECKOUT_ATTEMPT_TTL_MS
      ? { id: parsed.id, createdAt: parsed.createdAt }
      : null;
  } catch {
    return null;
  }
}

export function getCheckoutAttemptId(productId: string) {
  const key = storageKey(productId);
  let localStore: Storage | null = null;
  let sessionStore: Storage | null = null;
  try { localStore = localStorage; } catch { /* Storage can be denied. */ }
  try { sessionStore = sessionStorage; } catch { /* Storage can be denied. */ }
  const existing = (localStore && readAttempt(localStore, key)) || (sessionStore && readAttempt(sessionStore, key));
  const attempt = existing ?? { id: crypto.randomUUID(), createdAt: Date.now() };
  const serialized = JSON.stringify(attempt);

  try {
    localStorage.setItem(key, serialized);
  } catch {
    try {
      sessionStorage.setItem(key, serialized);
    } catch {
      // The in-memory attempt still prevents rapid duplicate requests in this tab.
    }
  }

  return attempt.id;
}

export function clearCheckoutAttempt(productId: string) {
  const key = storageKey(productId);
  try { localStorage.removeItem(key); } catch { /* Storage can be denied. */ }
  try { sessionStorage.removeItem(key); } catch { /* Storage can be denied. */ }
}

export function clearCheckoutAttempts() {
  ["coin10", "coin30", "coin75", "wisp", "nebula", "supernova"].forEach(clearCheckoutAttempt);
}
