// api.js (Login_Panel) – a bejelentkezés szerverhívása.
// Az oldal csak az itt exportált függvényt ismeri, a fetch részletei nem.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { ApiError, postJson, fakeDelay } from '../../Shared/js/http.js';

// Az oldalaknak elég innen importálni a hibatípust is
export { ApiError };

// Bejelentkezés. Paraméter: { username, password }
// TODO-BACKEND: POST /api/auth/login
//   Kérés (JSON):  { "username": "...", "password": "..." }
//   Siker:         200 OK  + { "id": 1, "username": "...", "role": "DIAK" | "TANAR" | "SUPERADMIN", "twoFactorRequired": false, "challenge": null }
//   Kétlépcsős belépésnél (v27): 200 OK + { "twoFactorRequired": true, "challenge": "..." } (a felhasználó adatai null): a belépést a verifyTwoFactor fejezi be
//   Hiba:          401 (hibás név vagy jelszó, field: "credentials") vagy 403 (letiltott fiók)  + { "field", "message" }
export function loginUser({ username, password }) {
  if (USE_FAKE_BACKEND) {
    return fakeLoginUser({ username, password });
  }
  return postJson('/auth/login', { username, password });
}

// A belépés második lépése: a jelszó után kapott jegy és a hitelesítő alkalmazás 6 jegyű kódja.
// TODO-BACKEND: POST /api/auth/2fa/verify  (v27, új)
//   Kérés (JSON):  { "challenge": "...", "code": "123456" }
//   Siker:         200 OK + ugyanaz, mint a sikeres /login válasza
//   Hiba:          401 (field: "code" – hibás vagy már felhasznált kód; field nélkül – lejárt jegy, újra be kell jelentkezni), 403 (letiltott fiók)
export function verifyTwoFactor({ challenge, code }) {
  if (USE_FAKE_BACKEND) {
    return fakeVerifyTwoFactor({ challenge, code });
  }
  return postJson('/auth/2fa/verify', { challenge, code });
}

// ==========================================================================
// TODO-BACKEND: az alábbi "fake" blokk törlendő, ha kész a szerver.
// Kipróbálható fiókok (a jelszó mindegyiknél: jelszo123):
//   diak    -> belépés diákként
//   tanar   -> belépés tanárként
//   tiltott -> letiltott fiók (403-as hiba)
//   admin   -> admin, kétlépcsős belépéssel (a kód: 123456)
// Minden más név vagy jelszó -> hibás adatok (401-es hiba)
// ==========================================================================
const FAKE_DELAY_MS = 600;
const FAKE_PASSWORD = 'jelszo123';
const FAKE_USERS = {
  diak: { id: 1, role: 'DIAK', banned: false },
  tanar: { id: 2, role: 'TANAR', banned: false },
  tiltott: { id: 3, role: 'DIAK', banned: true },
  admin: { id: 4, role: 'SUPERADMIN', banned: false, twoFactor: true },
};
const FAKE_CODE = '123456';

async function fakeLoginUser({ username, password }) {
  await fakeDelay(FAKE_DELAY_MS);

  const user = FAKE_USERS[username.toLowerCase()];

  if (!user || password !== FAKE_PASSWORD) {
    throw new ApiError('Hibás felhasználónév vagy jelszó', { status: 401, field: 'credentials' });
  }
  if (user.banned) {
    throw new ApiError('A fiókodat letiltották. Fordulj a tanárodhoz vagy az adminisztrátorhoz.', { status: 403 });
  }
  if (user.twoFactor) {
    return { twoFactorRequired: true, challenge: `fake-${username.toLowerCase()}` };
  }
  return { id: user.id, username: username.toLowerCase(), role: user.role };
}

async function fakeVerifyTwoFactor({ challenge, code }) {
  await fakeDelay(FAKE_DELAY_MS);

  if (!challenge.startsWith('fake-')) {
    throw new ApiError('A bejelentkezés lejárt, jelentkezz be újra', { status: 401 });
  }
  if (code !== FAKE_CODE) {
    throw new ApiError('Hibás vagy már felhasznált kód', { status: 401, field: 'code' });
  }
  const username = challenge.slice('fake-'.length);
  return { id: FAKE_USERS[username].id, username, role: FAKE_USERS[username].role };
}
