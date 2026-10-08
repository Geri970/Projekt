// http.js – a szerverhívások közös alapjai: hibatípus és JSON-kérések.
// Az oldalak nem közvetlenül ezt használják, hanem a saját panelük api.js fájlját.

import { API_BASE_URL } from './config.js';

const UNKNOWN_ERROR_MESSAGE = 'Hiba történt, próbáld újra később.';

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

export function deleteRequest(path) {
  return requestJson(path, { method: 'DELETE' });
}

// Hálózati hiba esetén a fetch maga dob hibát (TypeError), azt az oldal kezeli.
async function requestJson(path, options) {
  const response = await fetch(API_BASE_URL + path, options);

  // Ha a válasz nem JSON (pl. szerverhiba HTML-oldala), üres objektummal dolgozunk tovább
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.message ?? UNKNOWN_ERROR_MESSAGE, {
      status: response.status,
      field: data.field ?? undefined,
    });
  }
  return data;
}

// Csak a "fake" blokkokhoz: kis késleltetés, hogy a töltési állapot is látszódjon.
// TODO-BACKEND: a fake blokkokkal együtt törölhető.
export function fakeDelay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
