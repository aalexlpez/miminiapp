// ADR-MMA-027: temporary state for this tab only, validated on restore.
import { isEmpty, parseDecision, type Decision } from '../domain/decision';

export const sessionKey = 'miminiapp.sopesa.v1';

export type SessionWarning = 'invalid' | 'unavailable';

export function restoreSession(): {
  decision?: Decision;
  warning?: SessionWarning;
} {
  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(sessionKey);
  } catch {
    return { warning: 'unavailable' };
  }
  if (raw === null) return {};
  try {
    const decision = parseDecision(JSON.parse(raw));
    if (decision) return { decision };
  } catch {
    // Invalid JSON is handled like an incompatible session.
  }
  try {
    window.sessionStorage.removeItem(sessionKey);
  } catch {
    // Nothing else to do: the state starts empty either way.
  }
  return { warning: 'invalid' };
}

/** Save, or remove the key when nothing is left; false if storage fails. */
export function saveSession(decision: Decision): boolean {
  try {
    if (isEmpty(decision)) window.sessionStorage.removeItem(sessionKey);
    else window.sessionStorage.setItem(sessionKey, JSON.stringify(decision));
    return true;
  } catch {
    return false;
  }
}
