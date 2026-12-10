// user-api.js – a felhasználókezelés szerverhívásai (tanári és admin oldal közös használatra).
// Az oldalak csak az itt exportált függvényeket ismerik, a fetch részletei nem.
// Az actorId a műveletet végző tanár / admin (JWT híján a kliens szava, a szerver csak a jogosultságát ellenőrzi).

import { USE_FAKE_BACKEND } from './config.js';
import { ApiError, getJson, putJson, deleteRequest, fakeDelay } from './http.js';

// A felhasználók listája (csak tanár / admin kérheti).
// TODO-BACKEND: GET /api/users?actorId=3  (v12)
//   Siker: 200 OK + [{ "id": 4, "name": "Kovács Péter", "email": "...", "role": "DIAK", "banned": false, "founder": false, "schoolName": "Kossuth Lajos Gimnázium" | null, "createdAt": "2026-09-01T10:00:00" }]
//   Hiba:  403 { "message": "Ehhez a művelethez tanári jogosultság kell!" }
// v25: a tanár csak a saját iskolájának felhasználóit kapja, az admin mindenkit. Új mezők: "founder" (az iskola alapítója-e),
//   "schoolName" (v26: az iskola neve vagy null).
export function getUsers(actorId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetUsers();
  }
  return getJson(`/users?actorId=${actorId}`);
}

// Egy felhasználó módosítása. change: 'tanar' | 'diak' | 'tiltas' | 'feloldas'
// reason: az indok (a napló rögzíti); az admin tiltásához és rangmegvonásához (tiltas, diak) kötelező, a tanárnak elhagyható.
// TODO-BACKEND: PUT /api/users/{id}/{tanar|diak|tiltas|feloldas}?actorId=3  (v12)
//   Kérés (v27, elhagyható): { "reason": "..." }
//   Siker: 200 OK + a módosított felhasználó
//   Hiba:  400 (saját fiók, rossz szerepkör, admin indok nélkül: field "reason"), 403 (nem tanár / admin fiókja), 404, 409 (a tanárnak vannak szakkörei)
export function updateUser({ userId, actorId, change, reason }) {
  if (USE_FAKE_BACKEND) {
    return fakeUpdateUser(userId, change);
  }
  return putJson(`/users/${userId}/${change}?actorId=${actorId}`, reason === undefined ? {} : { reason });
}

// Felhasználó törlése (a szerveren "soft delete").
// TODO-BACKEND: DELETE /api/users/{id}/delete?actorId=3  (v12)  Siker: 204 No Content; hiba: mint fent
export function deleteUser({ userId, actorId }) {
  if (USE_FAKE_BACKEND) {
    return fakeDeleteUser(userId);
  }
  return deleteRequest(`/users/${userId}/delete?actorId=${actorId}`);
}

// --- Fake adatok (csak USE_FAKE_BACKEND = true esetén) ---
// TODO-BACKEND: a fake blokkokkal együtt törölhető.

const fakeUsers = [
  { id: 2, name: 'Tóth István', email: 'istvan@iskola.hu', role: 'TANAR', banned: false, createdAt: '2026-08-01T10:00:00' },
  { id: 11, name: 'Kovács Péter', email: 'peter@iskola.hu', role: 'DIAK', banned: false, createdAt: '2026-09-01T10:00:00' },
  { id: 12, name: 'Szabó Anna', email: 'anna@iskola.hu', role: 'DIAK', banned: false, createdAt: '2026-08-12T10:00:00' },
  { id: 13, name: 'Kiss Tamás', email: 'tamas@iskola.hu', role: 'SUPERADMIN', banned: false, createdAt: '2026-08-20T10:00:00' },
  { id: 14, name: 'Nagy Lilla', email: 'lilla@iskola.hu', role: 'DIAK', banned: true, createdAt: '2026-08-15T10:00:00' },
  { id: 15, name: 'Varga Éva', email: 'eva@iskola.hu', role: 'TANAR', banned: false, createdAt: '2026-08-02T10:00:00' },
];

async function fakeGetUsers() {
  await fakeDelay(400);
  return fakeUsers.map((user) => ({ ...user }));
}

async function fakeUpdateUser(userId, change) {
  await fakeDelay(300);
  const user = fakeUsers.find(({ id }) => id === userId);
  if (user === undefined) {
    throw new ApiError('Felhasználó nem található!', { status: 404 });
  }
  const changes = {
    tanar: { role: 'TANAR' }, diak: { role: 'DIAK' }, tiltas: { banned: true }, feloldas: { banned: false },
  };
  Object.assign(user, changes[change]);
  return { ...user };
}

async function fakeDeleteUser(userId) {
  await fakeDelay(300);
  const index = fakeUsers.findIndex(({ id }) => id === userId);
  if (index === -1) {
    throw new ApiError('Felhasználó nem található!', { status: 404 });
  }
  fakeUsers.splice(index, 1);
  return {};
}

