// api.js (School_Panel) – az iskolához csatlakozás és az iskola-alapítás szerverhívásai.
// Az oldalak csak az itt exportált függvényeket ismerik, a fetch részletei nem.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { ApiError, deleteRequest, getJson, postForm, postJson, fakeDelay } from '../../Shared/js/http.js';

export { ApiError };

// A jóváhagyott iskolák (ide lehet csatlakozni). Csak nyilvános adat van benne.
// TODO-BACKEND: GET /api/school/APPROVED  (v22: új mezők)
//   Siker: 200 OK + [ { "id": 1, "name": "Kossuth Lajos Gimnázium", "varos": "Debrecen", "intezmenyTipus": "GIMNAZIUM" | null, "omAzonosito": "035234" | null,
//                       "statusz": "APPROVED", "szakkorokSzama": 5, "tanarokSzama": 12, "diakokSzama": 340 } ]
export function getApprovedSchools() {
  return USE_FAKE_BACKEND ? fakeGetApprovedSchools() : getJson('/school/APPROVED');
}

// A diák csatlakozási kérelmei (a legújabb elöl).
// TODO-BACKEND: GET /api/membership/user/{userId}  (v21, új)
//   Siker: 200 OK + [ { "id", "schoolId", "schoolName", "varos", "userId", "userName", "userEmail",
//                       "role": "DIAK", "founder": false, "status": "PENDING" | "ACTIVE" | "REJECTED", "requestedAt" } ]
export function getMyMemberships(userId) {
  return USE_FAKE_BACKEND ? fakeGetMyMemberships(userId) : getJson(`/membership/user/${userId}`);
}

// Csatlakozási kérelem küldése. Az iskola tanárai bírálják el.
// TODO-BACKEND: POST /api/membership  (v21, új)
//   Kérés: { "userId": 4, "schoolId": 1 }
//   Siker: 201 Created + a kérelem (mint a listában)
//   Hiba:  400 ("field": "schoolId", nincs jóváhagyva), 403 (nem diák), 404, 409 (már tag / van függő kérelme / függő iskola-kérelme)
export function requestToJoin({ userId, schoolId }) {
  return USE_FAKE_BACKEND ? fakeRequestToJoin({ userId, schoolId }) : postJson('/membership', { userId, schoolId });
}

// Függő csatlakozási kérelem visszavonása.
// TODO-BACKEND: DELETE /api/membership/{id}?userId=4  (v21, új)  Siker: 204 No Content, hiba: 403 (nem a sajátod), 409 (már elbírált)
export function cancelJoinRequest({ membershipId, userId }) {
  return USE_FAKE_BACKEND ? fakeCancelJoinRequest(membershipId) : deleteRequest(`/membership/${membershipId}?userId=${userId}`);
}

// A diák alapítási kérelmei (a legújabb elöl), a teljes adatokkal.
// TODO-BACKEND: GET /api/school/founder/{userId}  (v22: új válaszalak)
//   Siker: 200 OK + [ { "id": 10, "azonosito": "EDU-K-2026-0010", "statusz": "PENDING" | "APPROVED" | "REJECTED", "name", "omAzonosito", "intezmenyTipus",
//                       "fenntarto", "weboldal", "iranyitoszam", "varos", "utca", "cim": "4024 Debrecen, Kossuth utca 12.", "titkarsagTelefon", "iskolaEmail",
//                       "igazgatoNev", "igazgatohelyettesNev", "igazgatoEmail", "kerelmezoNev", "beosztas", "kerelmezoTelefon", "kerelmezoEmail",
//                       "dokumentumNev": "megbizolevel.pdf", "dokumentumMeret": 1258291, "elutasitasOka": "..." | null, "createdAt", "decidedAt" | null } ]
export function getMyFoundedSchools(userId) {
  return USE_FAKE_BACKEND ? fakeGetMyFoundedSchools() : getJson(`/school/founder/${userId}`);
}

// Iskola-alapítási kérelem igazoló dokumentummal. Az admin hagyja jóvá; jóváhagyáskor a kérelmező tanár és az iskola alapítója lesz.
// Paraméter: { founderId, name, omAzonosito, intezmenyTipus, fenntarto, weboldal, iranyitoszam, varos, utca, titkarsagTelefon, iskolaEmail,
//              igazgatoNev, igazgatohelyettesNev, igazgatoEmail, kerelmezoNev, beosztas, kerelmezoTelefon, kerelmezoEmail,
//              adatkezelesElfogadva, nyilatkozatElfogadva, document (File) }
// TODO-BACKEND: POST /api/school  (v22: multipart/form-data)
//   Kérés: "data" rész = JSON (a fenti mezők a document nélkül, application/json), "document" rész = a fájl (PDF / PNG / JPG, legfeljebb 5 MB)
//   Siker: 201 Created + a kérelem (mint a GET /school/founder-nél)
//   Hiba:  400 { "field": <bármelyik mezőnév> | "document", "message" }, 403 (nem diák), 404, 409 ("field": "name" | "omAzonosito" = foglalt; mezőtlen = már tag / függő kérelem)
export function createSchool({ document, ...fields }) {
  if (USE_FAKE_BACKEND) {
    return fakeCreateSchool({ document, ...fields });
  }
  const form = new FormData();
  form.append('data', new Blob([JSON.stringify(fields)], { type: 'application/json' }));
  form.append('document', document);
  return postForm('/school', form);
}

// A saját, függő alapítási kérelem visszavonása (a feltöltött fájl is törlődik).
// TODO-BACKEND: DELETE /api/school/request/{schoolId}?founderId=4  (v22, új)  Siker: 204 No Content, hiba: 403 (nem a sajátod), 404, 409 (már elbírált)
export function withdrawSchoolRequest({ schoolId, founderId }) {
  return USE_FAKE_BACKEND ? fakeWithdrawSchoolRequest(schoolId) : deleteRequest(`/school/request/${schoolId}?founderId=${founderId}`);
}

// A meghívó nyilvános adatai (a fogadó oldalhoz; belépés nélkül is kérhető).
// TODO-BACKEND: GET /api/invite/{code}  (v25, új)
//   Siker: 200 OK + { "schoolId", "schoolName", "varos", "tanarokSzama", "diakokSzama", "invitedBy": "Tóth István", "expiresAt" }
//   Hiba:  404 (érvénytelen, visszavont vagy lejárt meghívó)
export function getInvitePreview(code) {
  return USE_FAKE_BACKEND ? fakeGetInvitePreview(code) : getJson(`/invite/${encodeURIComponent(code)}`);
}

// Csatlakozás a meghívóval: azonnal aktív tag.
// TODO-BACKEND: POST /api/invite/{code}/accept  (v25, új)  Kérés: { "userId": 4 }  Siker: 204 No Content
//   Hiba: 403 (nem diák), 404, 409 (már tag / függő kérelme van / függő iskola-kérelme van)
export function acceptInvite({ code, userId }) {
  return USE_FAKE_BACKEND ? fakeDelay(400).then(() => ({})) : postJson(`/invite/${encodeURIComponent(code)}/accept`, { userId });
}

// --- Fake adatok (csak USE_FAKE_BACKEND = true esetén) ---
// TODO-BACKEND: a fake blokkokkal együtt törölhető.

const fakeSchools = [
  { id: 1, name: 'Kossuth Lajos Gimnázium', varos: 'Debrecen', intezmenyTipus: 'GIMNAZIUM', omAzonosito: '035234', statusz: 'APPROVED', szakkorokSzama: 5, tanarokSzama: 12, diakokSzama: 340 },
  { id: 2, name: 'Ady Endre Technikum', varos: 'Miskolc', intezmenyTipus: 'TECHNIKUM', omAzonosito: '027611', statusz: 'APPROVED', szakkorokSzama: 2, tanarokSzama: 7, diakokSzama: 190 },
  { id: 3, name: 'Jókai Mór Általános Iskola', varos: 'Komárom', intezmenyTipus: 'ALTALANOS_ISKOLA', omAzonosito: '030112', statusz: 'APPROVED', szakkorokSzama: 1, tanarokSzama: 11, diakokSzama: 233 },
];
let fakeMemberships = [];
let fakeFounded = [];
let nextFakeId = 100;

async function fakeGetApprovedSchools() {
  await fakeDelay(250);
  return fakeSchools.map((school) => ({ ...school }));
}

async function fakeGetMyMemberships() {
  await fakeDelay(250);
  return fakeMemberships.map((membership) => ({ ...membership }));
}

async function fakeRequestToJoin({ userId, schoolId }) {
  await fakeDelay(300);
  const school = fakeSchools.find(({ id }) => id === schoolId);
  if (fakeMemberships.some(({ status }) => status === 'PENDING' || status === 'ACTIVE')) {
    throw new ApiError('Már van függő kérelmed vagy iskolád!', { status: 409 });
  }
  const membership = {
    id: nextFakeId++, schoolId, schoolName: school.name, varos: school.varos, userId, role: 'DIAK',
    founder: false, status: 'PENDING', requestedAt: new Date().toISOString(),
  };
  fakeMemberships = [membership, ...fakeMemberships];
  return { ...membership };
}

async function fakeCancelJoinRequest(membershipId) {
  await fakeDelay(250);
  fakeMemberships = fakeMemberships.filter(({ id }) => id !== membershipId);
  return {};
}

async function fakeGetMyFoundedSchools() {
  await fakeDelay(250);
  return fakeFounded.map((school) => ({ ...school }));
}

async function fakeCreateSchool({ document, ...fields }) {
  await fakeDelay(500);
  if (fakeSchools.concat(fakeFounded).some((school) => school.name.toLowerCase() === fields.name.toLowerCase())) {
    throw new ApiError('Már létezik ilyen nevű iskola!', { status: 409, field: 'name' });
  }
  const id = nextFakeId++;
  const request = {
    ...fields,
    id,
    azonosito: `EDU-K-${new Date().getFullYear()}-${String(id).padStart(4, '0')}`,
    statusz: 'PENDING',
    cim: `${fields.iranyitoszam} ${fields.varos}, ${fields.utca}`,
    dokumentumNev: document.name,
    dokumentumMeret: document.size,
    elutasitasOka: null,
    createdAt: new Date().toISOString().slice(0, 19),
    decidedAt: null,
  };
  fakeFounded = [request, ...fakeFounded];
  return { ...request };
}

async function fakeWithdrawSchoolRequest(schoolId) {
  await fakeDelay(250);
  fakeFounded = fakeFounded.filter(({ id }) => id !== schoolId);
  return {};
}

async function fakeGetInvitePreview(code) {
  await fakeDelay(300);
  if (!code.startsWith('DEMO')) {
    throw new ApiError('A meghívó érvénytelen vagy lejárt.', { status: 404 });
  }
  return {
    schoolId: 1, schoolName: 'Kossuth Lajos Gimnázium', varos: 'Debrecen', tanarokSzama: 12, diakokSzama: 340,
    invitedBy: 'Tóth István', expiresAt: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().slice(0, 19),
  };
}
