// api.js (Profile_Panel) – a Profil oldal szerverhívásai.
// Az oldal csak az itt exportált függvényeket ismerik, a fetch részletei nem.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { getLoggedInUser } from '../../Shared/js/session.js';
import { ApiError, getJson, putJson, fakeDelay } from '../../Shared/js/http.js';

export { ApiError };

// A saját fiók adatai.
// TODO-BACKEND: GET /api/account/{id}  (v18; a v19-ben a válasz új mezőkkel bővült)
//   Siker: 200 OK + { "id": 4, "name": "Kovács Péter", "email": "peter@iskola.hu", "role": "DIAK", "banned": false, "createdAt": "2026-09-01T10:00:00",
//                     "bio": "Szeretek robotokat építeni." | null, "avatar": "rocket" | null, "avatarColor": "blue" | null,
//                     "schoolId": 1 | null, "schoolName": "Széchenyi István Technikum" | null, "className": "13.B" | null }
//   Hiba:  404 { "message": "Nincs ilyen felhasználó!" }
export function getAccount(userId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetAccount(userId);
  }
  return getJson(`/account/${userId}`);
}

// A felhasználónév és az e-mail módosítása. A mentéshez a jelenlegi jelszó kell (JWT híján ez védi a fiókot).
// TODO-BACKEND: PUT /api/account/{id}/profile  (v18)
//   Kérés: { "username": "peter", "email": "peter@iskola.hu", "currentPassword": "..." }
//   Siker: 200 OK + a módosított fiók (mint fent)
//   Hiba:  400 { "field": "username" | "email", "message": "..." }, 403 { "field": "currentPassword", "message": "A jelenlegi jelszó hibás" },
//          409 { "field": "username" | "email", "message": "Ez a felhasználónév már foglalt" }
// Figyelem: a felhasználónév a belépéshez is kell, ezért módosításkor a böngészőben tárolt név is frissül.
export function updateProfile({ userId, username, email, currentPassword }) {
  if (USE_FAKE_BACKEND) {
    return fakeUpdateProfile({ userId, username, email, currentPassword });
  }
  return putJson(`/account/${userId}/profile`, { username, email, currentPassword });
}

// A "Rólam" rész: bemutatkozás, avatar és színe, osztály. Az iskolát innen nem lehet állítani (v21: kérelem + jóváhagyás). Jelszó nem kell hozzá (nem érinti a belépést).
// Az avatar és a szín kulcs (lista: Shared/js/avatar-options.js); az üres érték / null törli a beállítást.
// TODO-BACKEND: PUT /api/account/{id}/about  (v19, új végpont)
//   Kérés: { "bio": "...", "avatar": "rocket" | "", "avatarColor": "blue" | "", "className": "13.B" | "" }
//   Siker: 200 OK + a módosított fiók (mint a GET-nél)
//   Hiba:  400 { "field": "bio" | "avatar" | "avatarColor" | "className", "message": "..." }, 404 (nincs ilyen fiók)
export function updateAbout({ userId, bio, avatar, avatarColor, className }) {
  if (USE_FAKE_BACKEND) {
    return fakeUpdateAbout({ userId, bio, avatar, avatarColor, className });
  }
  return putJson(`/account/${userId}/about`, { bio, avatar, avatarColor, className });
}

// Jelszócsere.
// TODO-BACKEND: PUT /api/account/{id}/password  (v18)
//   Kérés: { "currentPassword": "...", "newPassword": "..." }
//   Siker: 204 No Content
//   Hiba:  400 { "field": "newPassword", "message": "A jelszó legalább 8 karakter hosszú legyen" }, 403 { "field": "currentPassword", ... }
export function changePassword({ userId, currentPassword, newPassword }) {
  if (USE_FAKE_BACKEND) {
    return fakeChangePassword({ currentPassword, newPassword });
  }
  return putJson(`/account/${userId}/password`, { currentPassword, newPassword });
}

// --- Fake adatok (csak USE_FAKE_BACKEND = true esetén) ---
// TODO-BACKEND: a fake blokkokkal együtt törölhető.

const FAKE_TAKEN_NAMES = ['admin', 'tamas'];
let fakeAccount = null;
let fakePassword = 'jelszo123';

// A fiók a bejelentkezett felhasználó nevéből áll elő (a fake módban nincs szerver, ami tárolná)
function getFakeAccount(userId) {
  if (fakeAccount === null) {
    const user = getLoggedInUser();
    fakeAccount = {
      id: userId,
      name: user.username,
      email: `${user.username.toLowerCase()}@iskola.hu`,
      role: user.role,
      banned: false,
      createdAt: '2026-09-01T10:00:00',
      bio: null,
      avatar: null,
      avatarColor: null,
      schoolId: null,
      schoolName: null,
      className: null,
    };
  }
  return fakeAccount;
}

function requireFakePassword(currentPassword) {
  if (currentPassword !== fakePassword) {
    throw new ApiError('A jelenlegi jelszó hibás', { status: 403, field: 'currentPassword' });
  }
}

async function fakeGetAccount(userId) {
  await fakeDelay(300);
  return { ...getFakeAccount(userId) };
}

async function fakeUpdateProfile({ userId, username, email, currentPassword }) {
  await fakeDelay(400);
  requireFakePassword(currentPassword);
  if (FAKE_TAKEN_NAMES.includes(username.toLowerCase())) {
    throw new ApiError('Ez a felhasználónév már foglalt', { status: 409, field: 'username' });
  }
  Object.assign(getFakeAccount(userId), { name: username, email: email.toLowerCase() });
  return { ...getFakeAccount(userId) };
}

async function fakeUpdateAbout({ userId, bio, avatar, avatarColor, className }) {
  await fakeDelay(400);
  Object.assign(getFakeAccount(userId), {
    bio: bio || null,
    avatar: avatar || null,
    avatarColor: avatarColor || null,
    className: className || null,
  });
  return { ...getFakeAccount(userId) };
}

async function fakeChangePassword({ currentPassword, newPassword }) {
  await fakeDelay(400);
  requireFakePassword(currentPassword);
  fakePassword = newPassword;
  return {};
}
