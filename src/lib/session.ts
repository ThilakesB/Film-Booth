import type { StripSession } from '../../shared/types';

const LATEST_SESSION_KEY = 'filmbooth_latest_session';
const SESSION_PREFIX = 'filmbooth_session_';

export function generateLocalSessionId(): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${stamp}-${rand}`;
}

export function saveLocalSession(session: StripSession): void {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(session);

  for (const storage of [window.sessionStorage, window.localStorage]) {
    try {
      storage.setItem(`${SESSION_PREFIX}${session.id}`, serialized);
      storage.setItem(LATEST_SESSION_KEY, serialized);
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
}

export function loadLocalSession(id?: string): StripSession | null {
  if (typeof window === 'undefined') return null;
  const keys = id ? [`${SESSION_PREFIX}${id}`, LATEST_SESSION_KEY] : [LATEST_SESSION_KEY];

  for (const storage of [window.sessionStorage, window.localStorage]) {
    for (const key of keys) {
      try {
        const raw = storage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as StripSession;
        if (!id || parsed.id === id) {
          return parsed;
        }
      } catch {
        // Ignore malformed or inaccessible storage entries
      }
    }
  }
  return null;
}
