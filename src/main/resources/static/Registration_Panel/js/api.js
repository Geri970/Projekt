// api.js (Registration_Panel) – a regisztráció szerverhívása.
// Az oldal csak az itt exportált függvényt ismeri, a fetch részletei nem.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { ApiError, postJson, fakeDelay } from '../../Shared/js/http.js';

// Az oldalaknak elég innen importálni a hibatípust is
export { ApiError };

// Regisztráció. Paraméter: { username, email, password }
// TODO-BACKEND: POST /api/auth/register
//   Kérés (JSON):  { "username": "...", "email": "...", "password": "..." }
//   Siker:         201 Created  + { "id": 1, "username": "...", "role": "DIAK" }   (a role mindig DIAK)
//   Hiba:          400 (hibás adat) vagy 409 (foglalt név / e-mail)  + { "field": "username" | "email" | "password", "message": "..." }
export function registerUser({ username, email, password }) {
  if (USE_FAKE_BACKEND) {
    return fakeRegisterUser({ username, email, password });
  }
  return postJson('/auth/register', { username, email, password });
}

// ==========================================================================
// TODO-BACKEND: az alábbi "fake" blokk törlendő, ha kész a szerver.
// Foglalt felhasználónevek: diak, tanar, tiltott, admin, teszt
// Foglalt e-mail: foglalt@example.com
// Minden más adat sikeres regisztrációt ad (az új felhasználó mindig DIAK).
// ==========================================================================
const FAKE_DELAY_MS = 700;
const FAKE_TAKEN_USERNAMES = ['diak', 'tanar', 'tiltott', 'admin', 'teszt'];
const FAKE_TAKEN_EMAIL = 'foglalt@example.com';

async function fakeRegisterUser({ username, email }) {
  await fakeDelay(FAKE_DELAY_MS);

  if (FAKE_TAKEN_USERNAMES.includes(username.toLowerCase())) {
    throw new ApiError('Ez a felhasználónév már foglalt', { status: 409, field: 'username' });
  }
  if (email.toLowerCase() === FAKE_TAKEN_EMAIL) {
    throw new ApiError('Ezzel az e-mail címmel már van fiók', { status: 409, field: 'email' });
  }
  return { id: 100, username, role: 'DIAK' };
}
