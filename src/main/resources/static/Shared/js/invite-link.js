// invite-link.js – a meghívó link felépítése és a beírt link / kód értelmezése (a tanári ablak és a fogadó oldal közös része).

import { pageUrl } from './paths.js';

const CODE_PATTERN = /^[A-Z0-9]{4}(-[A-Z0-9]{4}){2}$/;

// Pl. http://…/School_Panel/invite.html?code=K7X9-Q2MA-4RT8
export function buildInviteLink(code) {
  return `${pageUrl('schoolInvite')}?code=${encodeURIComponent(code)}`;
}

// A felhasználó beírhat teljes linket vagy csak kódot (kötőjel nélkül is). Érvénytelen alak esetén null.
export function parseInviteCode(text) {
  const trimmed = (text ?? '').trim();
  const fromLink = trimmed.includes('code=') ? new URLSearchParams(trimmed.split('?')[1] ?? '').get('code') : trimmed;
  const letters = (fromLink ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (letters.length !== 12) {
    return null;
  }
  const code = `${letters.slice(0, 4)}-${letters.slice(4, 8)}-${letters.slice(8)}`;
  return CODE_PATTERN.test(code) ? code : null;
}

// --- Függő meghívó: ha a vendég a meghívó oldaláról bejelentkezni megy, belépés után ide kerül vissza ---

const PENDING_INVITE_KEY = 'pendingInvite';

export function rememberPendingInvite(code) {
  try {
    sessionStorage.setItem(PENDING_INVITE_KEY, code);
  } catch {
    // tiltott tárhely esetén a felhasználó a linkre újra rákattinthat
  }
}

// Visszaadja és törli a megjegyzett kódot; null, ha nincs
export function takePendingInvite() {
  try {
    const code = sessionStorage.getItem(PENDING_INVITE_KEY);
    sessionStorage.removeItem(PENDING_INVITE_KEY);
    return code;
  } catch {
    return null;
  }
}
