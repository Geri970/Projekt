// api.js (Login_Panel) – a bejelentkezés szerverhívása.
// Az oldal csak az itt exportált függvényt ismeri, a fetch részletei nem.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { ApiError, postJson, fakeDelay } from '../../Shared/js/http.js';

// Az oldalaknak elég innen importálni a hibatípust is
export { ApiError };

// Bejelentkezés. Paraméter: { username, password }
// TODO-BACKEND: POST /api/auth/login
//   Kérés (JSON):  { "username": "...", "password": "..." }
//   Siker:         200 OK  + { "id": 1, "username": "...", "role": "DIAK" | "TANAR" | "SUPERADMIN" }
//   Hiba:          401 (hibás név vagy jelszó, field: "credentials") vagy 403 (letiltott fiók)  + { "field", "message" }
export function loginUser({ username, password }) {
  if (USE_FAKE_BACKEND) {
    return fakeLoginUser({ username, password });
  }
  return postJson('/auth/login', { username, password });
}

// ==========================================================================
// TODO-BACKEND: az alábbi "fake" blokk törlendő, ha kész a szerver.
// Kipróbálható fiókok (a jelszó mindegyiknél: jelszo123):
//   diak    -> belépés diákként
//   tanar   -> belépés tanárként
//   tiltott -> letiltott fiók (403-as hiba)
// Minden más név vagy jelszó -> hibás adatok (401-es hiba)
// ==========================================================================
const FAKE_DELAY_MS = 600;
const FAKE_PASSWORD = 'jelszo123';
const FAKE_USERS = {
  diak: { id: 1, role: 'DIAK', banned: false },
  tanar: { id: 2, role: 'TANAR', banned: false },
  tiltott: { id: 3, role: 'DIAK', banned: true },
};

async function fakeLoginUser({ username, password }) {
  await fakeDelay(FAKE_DELAY_MS);

  const user = FAKE_USERS[username.toLowerCase()];

  if (!user || password !== FAKE_PASSWORD) {
    throw new ApiError('Hibás felhasználónév vagy jelszó', { status: 401, field: 'credentials' });
  }
  if (user.banned) {
    throw new ApiError('A fiókodat letiltották. Fordulj a tanárodhoz vagy az adminisztrátorhoz.', { status: 403 });
  }
  return { id: user.id, username: username.toLowerCase(), role: user.role };
}
