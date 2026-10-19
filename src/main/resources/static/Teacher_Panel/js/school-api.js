// school-api.js (Teacher_Panel) – a tanár iskolakezelő szerverhívásai: csatlakozási kérelmek, meghívó link, kilépés.
// Az oldal csak az itt exportált függvényeket ismeri, a fetch részletei nem.
// Figyelem: JWT híján az actorId / userId a kliens szava, a szerver csak a tagságot ellenőrzi.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { ApiError, deleteRequest, getJson, postJson, putJson, fakeDelay } from '../../Shared/js/http.js';

// A tanár iskolája (a fiók adataiból).
// TODO-BACKEND: GET /api/account/{id}  →  { ..., "schoolId": 1 | null, "schoolName": "..." | null }
export async function getMySchool(userId) {
  if (USE_FAKE_BACKEND) {
    await fakeDelay(150);
    return { schoolId: 1, schoolName: 'Kossuth Lajos Gimnázium' };
  }
  const { schoolId, schoolName } = await getJson(`/account/${userId}`);
  return { schoolId, schoolName };
}

// Az iskola függő csatlakozási kérelmei (a legrégebbi elöl).
// TODO-BACKEND: GET /api/membership/school/{schoolId}?actorId=3  (v21)
//   Siker: 200 OK + [ { "id", "userId", "userName", "userEmail", "role": "DIAK", "status": "PENDING", "requestedAt", ... } ]
//   Hiba:  403 (nem az iskola tanára), 404
export function getJoinRequests({ schoolId, actorId }) {
  return USE_FAKE_BACKEND ? fakeGetJoinRequests() : getJson(`/membership/school/${schoolId}?actorId=${actorId}`);
}

// Kérelem elbírálása. decision: 'approve' | 'reject'
// TODO-BACKEND: PUT /api/membership/{id}/approve|reject?actorId=3  (v21)  Hiba: 403, 404, 409 (már elbírált)
export function decideJoinRequest({ membershipId, actorId, decision }) {
  return USE_FAKE_BACKEND
    ? fakeDecide(membershipId)
    : putJson(`/membership/${membershipId}/${decision}?actorId=${actorId}`, {});
}

// Az iskola érvényes meghívó linkje; null, ha nincs (404).
// TODO-BACKEND: GET /api/invite/school/{schoolId}?actorId=3  (v25, új)
//   Siker: 200 OK + { "code": "K7X9-Q2MA-4RT8", "createdAt", "expiresAt", "joinedCount": 4 }; hiba: 403, 404 (nincs érvényes meghívó)
export async function getInvite({ schoolId, actorId }) {
  if (USE_FAKE_BACKEND) {
    await fakeDelay(200);
    return fakeInvite === null ? null : { ...fakeInvite };
  }
  try {
    return await getJson(`/invite/school/${schoolId}?actorId=${actorId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

// Új meghívó (a régi érvénytelen lesz).
// TODO-BACKEND: POST /api/invite/school/{schoolId}?actorId=3  (v25, új)  Siker: 201 + mint fent; hiba: 400 (nincs jóváhagyva), 403, 404
export function createInvite({ schoolId, actorId }) {
  return USE_FAKE_BACKEND ? fakeCreateInvite() : postJson(`/invite/school/${schoolId}?actorId=${actorId}`, {});
}

// TODO-BACKEND: DELETE /api/invite/school/{schoolId}?actorId=3  (v25, új)  Siker: 204; hiba: 403, 404
export function revokeInvite({ schoolId, actorId }) {
  return USE_FAKE_BACKEND ? fakeRevokeInvite() : deleteRequest(`/invite/school/${schoolId}?actorId=${actorId}`);
}

// Kilépés az iskolából (a tanár diák lesz, az iskola nélkül marad).
// TODO-BACKEND: DELETE /api/membership/leave?userId=3  (v25, új)  Siker: 204; hiba: 403 (az alapító nem léphet ki), 404
export function leaveSchool(userId) {
  return USE_FAKE_BACKEND ? fakeDelay(300).then(() => ({})) : deleteRequest(`/membership/leave?userId=${userId}`);
}

// --- Fake adatok (csak USE_FAKE_BACKEND = true esetén) ---
// TODO-BACKEND: a fake blokkokkal együtt törölhető.

let fakeRequests = [
  { id: 201, userId: 21, userName: 'Horváth Dóra', userEmail: 'dora@iskola.hu', role: 'DIAK', status: 'PENDING', requestedAt: '2026-10-02T09:12:00' },
  { id: 202, userId: 22, userName: 'Farkas Bence', userEmail: 'bence@iskola.hu', role: 'DIAK', status: 'PENDING', requestedAt: '2026-10-03T14:40:00' },
];
let fakeInvite = null;

async function fakeGetJoinRequests() {
  await fakeDelay(250);
  return fakeRequests.map((request) => ({ ...request }));
}

async function fakeDecide(membershipId) {
  await fakeDelay(300);
  fakeRequests = fakeRequests.filter(({ id }) => id !== membershipId);
  return {};
}

async function fakeCreateInvite() {
  await fakeDelay(300);
  const now = Date.now();
  fakeInvite = {
    code: 'DEMO-7K3P-X9QM',
    createdAt: new Date(now).toISOString().slice(0, 19),
    expiresAt: new Date(now + 7 * 24 * 3600 * 1000).toISOString().slice(0, 19),
    joinedCount: 0,
  };
  return { ...fakeInvite };
}

async function fakeRevokeInvite() {
  await fakeDelay(250);
  fakeInvite = null;
  return {};
}
