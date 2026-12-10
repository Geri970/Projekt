// http.js – a szerverhívások közös alapjai: hibatípus és JSON-kérések.
// Az oldalak nem közvetlenül ezt használják, hanem a saját panelük api.js fájlját.

import { API_BASE_URL } from './config.js';
import { clearLoggedInUser, getAuthToken } from './session.js';
import { pageUrl } from './paths.js';

const UNKNOWN_ERROR_MESSAGE = 'Hiba történt, próbáld újra később.';

// Ezekhez nem kell token (belépés előtt hívjuk őket), és a 401 itt hibás adatot jelent, nem lejárt munkamenetet
const PUBLIC_PATHS = ['/auth/login', '/auth/register', '/auth/2fa/verify'];

// Saját hibatípus: a szerver által küldött, a felhasználónak szánt hibát hordozza.
//   message – a felhasználónak megjeleníthető szöveg
//   status  – HTTP állapotkód (pl. 401)
//   field   – melyik mezőre vonatkozik (pl. 'username', 'credentials'), ha van ilyen
export class ApiError extends Error {
  constructor(message, { status, field } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.field = field;
  }
}

export function getJson(path) {
  return requestJson(path, { method: 'GET' });
}

export function postJson(path, body) {
  return requestJson(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function putJson(path, body) {
  return requestJson(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// Fájlfeltöltéses kérés (multipart). A Content-Type fejlécet nem állítjuk be: a böngésző teszi hozzá a határoló (boundary) értékkel.
export function postForm(path, formData) {
  return requestJson(path, { method: 'POST', body: formData });
}

// Fájl letöltése (pl. az igazoló dokumentum). Siker: Blob; hiba: ugyanaz az ApiError, mint a JSON-kéréseknél.
export async function getBlob(path) {
  const response = await fetch(API_BASE_URL + path, withAuth(path, { method: 'GET' }));
  if (!response.ok) {
    throw await toApiError(response, path);
  }
  return response.blob();
}

export function deleteRequest(path) {
  return requestJson(path, { method: 'DELETE' });
}

// Hálózati hiba esetén a fetch maga dob hibát (TypeError), azt az oldal kezeli.
async function requestJson(path, options) {
  const response = await fetch(API_BASE_URL + path, withAuth(path, options));

  if (!response.ok) {
    throw await toApiError(response, path);
  }
  // Ha a válasz nem JSON (pl. szerverhiba HTML-oldala), üres objektummal dolgozunk tovább
  return response.json().catch(() => ({}));
}

// A nem nyilvános hívásokhoz hozzáteszi a tokent ("Authorization: Bearer ..."). A többi beállítás változatlan marad.
function withAuth(path, options) {
  const token = getAuthToken();
  if (!token || PUBLIC_PATHS.includes(path)) {
    return options;
  }
  return { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } };
}

// A hibás válaszból ApiError lesz a szerver üzenetével (ha nincs, általános szöveggel).
// 401 egy védett hívásnál: a token lejárt vagy érvénytelen, ezért kijelentkeztetjük, és a belépő oldalra küldjük.
async function toApiError(response, path) {
  const data = await response.json().catch(() => ({}));

  if (response.status === 401 && !PUBLIC_PATHS.includes(path)) {
    clearLoggedInUser();
    window.location.replace(pageUrl('login'));
  }

  return new ApiError(data.message ?? UNKNOWN_ERROR_MESSAGE, {
    status: response.status,
    field: data.field ?? undefined,
  });
}

// Csak a "fake" blokkokhoz: kis késleltetés, hogy a töltési állapot is látszódjon.
// TODO-BACKEND: a fake blokkokkal együtt törölhető.
export function fakeDelay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
