// api.js (Admin_Panel) – az admin felület szerverhívásai. Az oldalak csak az itt exportált függvényeket ismerik.
// Minden hívás az admin azonosítóját (actorId) küldi; JWT híján ez a kliens szava, a szerver csak a jogosultságát ellenőrzi.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { ApiError, getBlob, getJson, postJson, putJson, fakeDelay } from '../../Shared/js/http.js';

export { ApiError };
export { getUsers, updateUser } from '../../Shared/js/user-api.js';

// A dashboard számai és a tanár nélküli iskolák.
// TODO-BACKEND: GET /api/admin/stats?actorId=7  (v26, új)
//   Siker: 200 OK + { "pendingRequests": 5, "activeSchools": 38, "users": 2140, "clubs": 214,
//                     "schoolsWithoutTeacher": [ { "id", "name", "varos", "tanarokSzama": 0, "diakokSzama": 190, ... } ] }
//   Hiba:  403 (nem admin), 404
export function getAdminStats(actorId) {
  return USE_FAKE_BACKEND ? fakeGetStats() : getJson(`/admin/stats?actorId=${actorId}`);
}

// Az összes alapítási kérelem a teljes adatokkal (függő, elfogadott, elutasított), a legújabb elöl.
// TODO-BACKEND: GET /api/school/requests?actorId=7  (v26, új)
//   Siker: 200 OK + [ { "id": 10, "azonosito": "EDU-K-2026-0010", "statusz": "PENDING" | "APPROVED" | "REJECTED", "name", "omAzonosito",
//                       "intezmenyTipus", "fenntarto", "weboldal", "cim", "titkarsagTelefon", "iskolaEmail", "igazgatoNev",
//                       "igazgatohelyettesNev", "igazgatoEmail", "kerelmezoNev", "beosztas", "kerelmezoTelefon", "kerelmezoEmail",
//                       "dokumentumNev", "dokumentumMeret", "elutasitasOka", "createdAt", "decidedAt" } ]
//   Hiba:  403 (nem admin)
export function getSchoolRequests(actorId) {
  return USE_FAKE_BACKEND ? fakeGetRequests() : getJson(`/school/requests?actorId=${actorId}`);
}

// Az aktív és a felfüggesztett iskolák (tanár- és diákszámmal), az iskolák listájához.
// TODO-BACKEND: GET /api/admin/schools?actorId=7  (v27, új)
//   Siker: 200 OK + [ { "id", "name", "varos", "intezmenyTipus", "omAzonosito", "statusz": "APPROVED" | "SUSPENDED",
//                       "szakkorokSzama", "tanarokSzama", "diakokSzama" } ]
//   Hiba:  403 (nem admin)
export function getAdminSchools(actorId) {
  return USE_FAKE_BACKEND ? fakeGetSchools() : getJson(`/admin/schools?actorId=${actorId}`);
}

// Az igazoló dokumentum fájlja (Blob), megnyitásra.
// TODO-BACKEND: GET /api/school/request/{id}/document?actorId=7  (v26, új)  Siker: 200 + a fájl (PDF / PNG / JPG), "nosniff" fejléccel; hiba: 403, 404
export function getRequestDocument({ schoolId, actorId }) {
  return USE_FAKE_BACKEND
    ? fakeDelay(300).then(() => new Blob(['%PDF-1.4 demo'], { type: 'application/pdf' }))
    : getBlob(`/school/request/${schoolId}/document?actorId=${actorId}`);
}

// A kérelem elfogadása: az alapító tanár és az iskola alapítója lesz.
// TODO-BACKEND: PUT /api/school/{id}/approve?actorId=7  (v22)  Siker: 200 (szöveg); hiba: 403, 404, 409 (már elbírálva)
export function approveRequest({ schoolId, actorId }) {
  return USE_FAKE_BACKEND ? fakeDecide(schoolId, 'APPROVED') : putJson(`/school/${schoolId}/approve?actorId=${actorId}`, {});
}

// A kérelem elutasítása; az indok kötelező (legfeljebb 500 karakter), a kérelmező látni fogja.
// TODO-BACKEND: PUT /api/school/{id}/reject?actorId=7  (v22)  Kérés: { "reason": "..." }
//   Hiba: 400 ("field": "reason"), 403, 404, 409 (már elbírálva)
export function rejectRequest({ schoolId, actorId, reason }) {
  return USE_FAKE_BACKEND ? fakeDecide(schoolId, 'REJECTED', reason) : putJson(`/school/${schoolId}/reject?actorId=${actorId}`, { reason });
}

// Az aktív iskola felfüggesztése: nem lehet ide csatlakozni, meghívót elfogadni, szakkört létrehozni. Az indok kötelező (legfeljebb 500 karakter).
// TODO-BACKEND: PUT /api/school/{id}/suspend?actorId=7  (v27, új)  Kérés: { "reason": "..." }
//   Siker: 200 (szöveg); hiba: 400 (field "reason"), 403, 404, 409 (nem aktív iskola)
export function suspendSchool({ schoolId, actorId, reason }) {
  return USE_FAKE_BACKEND ? fakeSetSchoolStatus(schoolId, 'SUSPENDED') : putJson(`/school/${schoolId}/suspend?actorId=${actorId}`, { reason });
}

// A felfüggesztés feloldása.
// TODO-BACKEND: PUT /api/school/{id}/unsuspend?actorId=7  (v27, új)  Siker: 200 (szöveg); hiba: 403, 404, 409 (nincs felfüggesztve)
export function unsuspendSchool({ schoolId, actorId }) {
  return USE_FAKE_BACKEND ? fakeSetSchoolStatus(schoolId, 'APPROVED') : putJson(`/school/${schoolId}/unsuspend?actorId=${actorId}`, {});
}

// A napló legutóbbi bejegyzései (legfeljebb 500), a legújabb elöl. Csak olvasható: módosító végpont nincs.
// TODO-BACKEND: GET /api/admin/log?actorId=7  (v27, új)
//   Siker: 200 OK + [ { "id", "createdAt", "actorId", "actorName", "action": "SCHOOL_APPROVED" | "SCHOOL_REJECTED" | "SCHOOL_SUSPENDED" |
//                       "SCHOOL_UNSUSPENDED" | "ROLE_GRANTED" | "ROLE_REVOKED" | "USER_BANNED" | "USER_UNBANNED" | "USER_DELETED" |
//                       "ADMIN_LOGIN" | "LOGIN_2FA_FAILED" | "TWO_FACTOR_ENABLED" | "TWO_FACTOR_DISABLED",
//                       "targetType": "SCHOOL" | "USER" | null, "targetId", "targetName", "detail" (az indok) | null } ]
//   Hiba:  403 (nem admin)
export function getAuditLog(actorId) {
  return USE_FAKE_BACKEND ? fakeGetLog() : getJson(`/admin/log?actorId=${actorId}`);
}

// --- Kétlépcsős bejelentkezés (TOTP) beállítása ---

// TODO-BACKEND: GET /api/auth/2fa/status?userId=7  (v27, új)  Siker: 200 + { "enabled": true | false }; hiba: 404
export function getTwoFactorStatus(userId) {
  return USE_FAKE_BACKEND ? fakeTwoFactorStatus() : getJson(`/auth/2fa/status?userId=${userId}`);
}

// 1. lépés: a titok kérése (a jelszó megerősíti a kérést).
// TODO-BACKEND: POST /api/auth/2fa/setup  Kérés: { "userId": 7, "password": "..." }
//   Siker: 200 + { "secret": "JBSWY3DPEHPK3PXP...", "otpauthUrl": "otpauth://totp/EduSphere:..." }
//   Hiba:  403 (field "password"), 404, 409 (már be van kapcsolva)
export function startTwoFactorSetup({ userId, password }) {
  return USE_FAKE_BACKEND ? fakeStartSetup(password) : postJson('/auth/2fa/setup', { userId, password });
}

// 2. lépés: a hitelesítő alkalmazás első kódja bekapcsolja.
// TODO-BACKEND: POST /api/auth/2fa/enable  Kérés: { "userId": 7, "code": "123456" }  Siker: 204; hiba: 400 (field "code"), 404, 409
export function enableTwoFactor({ userId, code }) {
  return USE_FAKE_BACKEND ? fakeEnable(code) : postJson('/auth/2fa/enable', { userId, code });
}

// Kikapcsolás: jelszó és aktuális kód is kell.
// TODO-BACKEND: POST /api/auth/2fa/disable  Kérés: { "userId": 7, "password": "...", "code": "123456" }
//   Siker: 204; hiba: 400 (field "code"), 403 (field "password"), 404, 409 (nincs bekapcsolva)
export function disableTwoFactor({ userId, password, code }) {
  return USE_FAKE_BACKEND ? fakeDisable(password, code) : postJson('/auth/2fa/disable', { userId, password, code });
}

// --- Fake adatok (csak USE_FAKE_BACKEND = true esetén) ---
// TODO-BACKEND: a fake blokkokkal együtt törölhető.

let fakeRequests = [
  { id: 10, azonosito: 'EDU-K-2026-0010', statusz: 'PENDING', name: 'Kossuth Lajos Gimnázium', omAzonosito: '035234', intezmenyTipus: 'GIMNAZIUM',
    fenntarto: 'Debreceni Tankerületi Központ', weboldal: 'kossuth-gimnazium.hu', cim: '4024 Debrecen, Kossuth utca 12.', varos: 'Debrecen',
    titkarsagTelefon: '+36 52 123 456', iskolaEmail: 'titkarsag@kossuth-gimnazium.hu', igazgatoNev: 'Dr. Szabó Katalin', igazgatohelyettesNev: 'Kiss Ádám',
    igazgatoEmail: 'igazgato@kossuth-gimnazium.hu', kerelmezoNev: 'Nagy Csongor', beosztas: 'TANAR', kerelmezoTelefon: '+36 30 123 4567',
    kerelmezoEmail: 'csongor@email.hu', dokumentumNev: 'megbizolevel.pdf', dokumentumMeret: 1258291, elutasitasOka: null,
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString().slice(0, 19), decidedAt: null },
  { id: 11, azonosito: 'EDU-K-2026-0011', statusz: 'PENDING', name: 'Petőfi Sándor Általános Iskola', omAzonosito: '027760', intezmenyTipus: 'ALTALANOS_ISKOLA',
    fenntarto: 'Szegedi Tankerületi Központ', weboldal: 'petofi-szeged.hu', cim: '6720 Szeged, Petőfi utca 3.', varos: 'Szeged',
    titkarsagTelefon: '+36 62 111 222', iskolaEmail: 'iskola@petofi-szeged.hu', igazgatoNev: 'Balogh Anna', igazgatohelyettesNev: '',
    igazgatoEmail: 'igazgato@petofi-szeged.hu', kerelmezoNev: 'Farkas Judit', beosztas: 'TANAR', kerelmezoTelefon: '+36 20 555 1212',
    kerelmezoEmail: 'judit@email.hu', dokumentumNev: 'igazolas.png', dokumentumMeret: 340000, elutasitasOka: null,
    createdAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 19), decidedAt: null },
  { id: 8, azonosito: 'EDU-K-2026-0008', statusz: 'APPROVED', name: 'Arany János Gimnázium', omAzonosito: '035101', intezmenyTipus: 'GIMNAZIUM',
    fenntarto: 'Budapesti Tankerületi Központ', weboldal: '', cim: '1051 Budapest, Arany János utca 1.', varos: 'Budapest',
    titkarsagTelefon: '+36 1 222 3333', iskolaEmail: 'titkarsag@arany.hu', igazgatoNev: 'Kiss Ádám', igazgatohelyettesNev: '', igazgatoEmail: 'igazgato@arany.hu',
    kerelmezoNev: 'Tóth István', beosztas: 'TANAR', kerelmezoTelefon: '+36 30 999 8888', kerelmezoEmail: 'istvan@email.hu',
    dokumentumNev: 'megbizas.pdf', dokumentumMeret: 800000, elutasitasOka: null, createdAt: '2026-09-27T10:00:00', decidedAt: '2026-09-28T09:00:00' },
  { id: 7, azonosito: 'EDU-K-2026-0007', statusz: 'REJECTED', name: 'Test Iskola', omAzonosito: '000000', intezmenyTipus: 'EGYEB',
    fenntarto: '', weboldal: '', cim: '1000 Budapest, Teszt utca 1.', varos: 'Budapest', titkarsagTelefon: '+36 1 000 0000', iskolaEmail: 'teszt@teszt.hu',
    igazgatoNev: 'Teszt Elek', igazgatohelyettesNev: '', igazgatoEmail: 'elek@teszt.hu', kerelmezoNev: 'Teszt Elek', beosztas: 'TANAR',
    kerelmezoTelefon: '+36 1 000 0000', kerelmezoEmail: 'elek@teszt.hu', dokumentumNev: 'teszt.pdf', dokumentumMeret: 1000, elutasitasOka: 'Hiányos igazolás.',
    createdAt: '2026-09-27T09:00:00', decidedAt: '2026-09-28T11:00:00' },
];

async function fakeGetStats() {
  await fakeDelay(300);
  return { pendingRequests: fakeRequests.filter(({ statusz }) => statusz === 'PENDING').length, activeSchools: 38, users: 2140, clubs: 214, schoolsWithoutTeacher: [] };
}

async function fakeGetRequests() {
  await fakeDelay(300);
  return fakeRequests.map((request) => ({ ...request }));
}

let fakeSchools = [
  { id: 8, name: 'Arany János Gimnázium', varos: 'Budapest', intezmenyTipus: 'GIMNAZIUM', omAzonosito: '035101', statusz: 'APPROVED', szakkorokSzama: 4, tanarokSzama: 14, diakokSzama: 412 },
  { id: 9, name: 'Móricz Zsigmond Gimnázium', varos: 'Nyíregyháza', intezmenyTipus: 'GIMNAZIUM', omAzonosito: '033001', statusz: 'SUSPENDED', szakkorokSzama: 2, tanarokSzama: 0, diakokSzama: 80 },
];

async function fakeGetSchools() {
  await fakeDelay(300);
  return fakeSchools.map((school) => ({ ...school }));
}

async function fakeSetSchoolStatus(schoolId, statusz) {
  await fakeDelay(300);
  const school = fakeSchools.find(({ id }) => id === schoolId);
  if (school === undefined) {
    throw new ApiError('Nincs ilyen iskola!', { status: 404 });
  }
  school.statusz = statusz;
  return {};
}

const fakeLog = [
  { id: 3, createdAt: '2026-10-19T09:41:00', actorId: 7, actorName: 'Kiss Tamás', action: 'SCHOOL_APPROVED', targetType: 'SCHOOL', targetId: 8, targetName: 'Arany János Gimnázium', detail: null },
  { id: 2, createdAt: '2026-10-18T14:02:00', actorId: 7, actorName: 'Kiss Tamás', action: 'USER_BANNED', targetType: 'USER', targetId: 14, targetName: 'Nagy Lilla', detail: 'Sértő hozzászólások.' },
  { id: 1, createdAt: '2026-10-18T08:30:00', actorId: 7, actorName: 'Kiss Tamás', action: 'ADMIN_LOGIN', targetType: 'USER', targetId: 7, targetName: 'Kiss Tamás', detail: null },
];

async function fakeGetLog() {
  await fakeDelay(300);
  return fakeLog.map((entry) => ({ ...entry }));
}

// Fake 2FA: a jelszó "jelszo123", a kód "123456"
const FAKE_PASSWORD = 'jelszo123';
const FAKE_CODE = '123456';
const fakeTwoFactor = { enabled: false, secret: null };

async function fakeTwoFactorStatus() {
  await fakeDelay(200);
  return { enabled: fakeTwoFactor.enabled };
}

async function fakeStartSetup(password) {
  await fakeDelay(300);
  if (password !== FAKE_PASSWORD) {
    throw new ApiError('Hibás jelszó', { status: 403, field: 'password' });
  }
  fakeTwoFactor.secret = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
  return { secret: fakeTwoFactor.secret, otpauthUrl: `otpauth://totp/EduSphere:demo?secret=${fakeTwoFactor.secret}&issuer=EduSphere` };
}

async function fakeEnable(code) {
  await fakeDelay(300);
  if (code !== FAKE_CODE) {
    throw new ApiError('Hibás vagy már felhasznált kód', { status: 400, field: 'code' });
  }
  fakeTwoFactor.enabled = true;
  return {};
}

async function fakeDisable(password, code) {
  await fakeDelay(300);
  if (password !== FAKE_PASSWORD) {
    throw new ApiError('Hibás jelszó', { status: 403, field: 'password' });
  }
  if (code !== FAKE_CODE) {
    throw new ApiError('Hibás vagy már felhasznált kód', { status: 400, field: 'code' });
  }
  fakeTwoFactor.enabled = false;
  fakeTwoFactor.secret = null;
  return {};
}

async function fakeDecide(schoolId, statusz, reason = null) {
  await fakeDelay(400);
  const request = fakeRequests.find(({ id }) => id === schoolId);
  if (request === undefined) {
    throw new ApiError('Nincs ilyen iskola!', { status: 404 });
  }
  if (request.statusz !== 'PENDING') {
    throw new ApiError('Ez a kérelem már el van bírálva!', { status: 409 });
  }
  Object.assign(request, { statusz, elutasitasOka: reason, decidedAt: new Date().toISOString().slice(0, 19) });
  return {};
}
