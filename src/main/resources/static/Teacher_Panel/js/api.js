// api.js (Teacher_Panel) – a tanári felület szerverhívásai.
// Az oldalak csak az itt exportált függvényeket ismerik, a fetch részletei nem.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { ApiError, getJson, postJson, putJson, deleteRequest, fakeDelay } from '../../Shared/js/http.js';

export { ApiError };

// A tanár szakköreire érkezett összes jelentkezés (a törölt szakköröké nem).
// TODO-BACKEND: GET /api/jelentkezes/teacher/{teacherId}  (már létezik)
//   Siker: 200 OK + [{ "id": 1, "clubId": 2, "clubName": "Robotika", "userId": 5, "userName": "Kovács Péter",
//                      "userEmail": "...", "statusz": "FUGGOBEN", "jelentkezesDatum": "2026-10-01T10:00:00" }]
//   Hiba:  403 { "message": "Ez a lista csak tanároknak érhető el!" }
// TODO-BACKEND: a Figma-terv "osztály" és "megjegyzés" oszlopához a jelentkezésnek (és a felhasználónak) még
//   nincs ilyen mezője. Ha lesz: userClass és megjegyzes a válaszba, és az oszlopok a táblázatba.
export function getTeacherApplications(teacherId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetTeacherApplications();
  }
  return getJson(`/jelentkezes/teacher/${teacherId}`);
}

// Egy jelentkezés állapotának módosítása (jóváhagyás / elutasítás).
// TODO-BACKEND: PUT /api/jelentkezes/{id}/status  (már létezik)
//   Kérés: { "teacherId": 3, "statusz": "JOVAHAGYVA" }
//   Siker: 200 OK + a módosított jelentkezés
//   Hiba:  403 (nem a szakkör tanára), 409 { "message": "A szakkör betelt, a jelentkezés nem állítható vissza!" }
export function updateApplicationStatus({ applicationId, teacherId, statusz }) {
  if (USE_FAKE_BACKEND) {
    return fakeUpdateStatus(applicationId, statusz);
  }
  return putJson(`/jelentkezes/${applicationId}/status`, { teacherId, statusz });
}

// A tanár szakkörei a foglalt helyek számával.
// TODO-BACKEND: GET /api/szakkor/teacher/{teacherId}  (v11-ben ClubResponse listát ad)
//   Siker: 200 OK + [{ "id": 1, "name": "Robotika", "leiras": "...", "idopont": "Kedd 15:00–17:00", "helyszin": "204-es terem",
//                      "maxLetszam": 20, "jelentkezokSzama": 16, "kategoria": "SZAKKOR", ... }]
//   Hiba:  403 { "message": "Ez a lista csak tanároknak érhető el!" }
// TODO-BACKEND: a Figma-terv "Állapot" (Aktív / Piszkozat / Lezárt) és "Vezető tanár" oszlopához nincs adat, ezért nincsenek a listában.
export function getTeacherClubs(teacherId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetTeacherClubs();
  }
  return getJson(`/szakkor/teacher/${teacherId}`);
}

// A rendszer összes szakköre a tanár nevével (a Statisztikák / Tanárok oldalhoz; a diák-oldalak is ezt használják).
// TODO-BACKEND: GET /api/szakkor  (már létezik; ClubResponse lista, benne "tanarNev": "Tóth István" – null, ha a tanár nem található)
export function getAllClubs() {
  if (USE_FAKE_BACKEND) {
    return fakeGetAllClubs();
  }
  return getJson('/szakkor');
}

// A tanár szakköreinek értékelései (a Statisztikák / Értékelések oldalhoz).
// TODO-BACKEND: GET /api/rating/teacher/{teacherId}  (v16, új végpont)
//   Siker: 200 OK + [{ "id": 1, "clubId": 2, "star": 5, "opinion": "Nagyszerű volt!", "userName": "Kovács Péter",
//                      "szakkorName": "Robotika", "createdAt": "2026-10-01T10:00:00" }]  (a törölt értékeléseket nem adja vissza)
//   Hiba:  403 { "message": "Ez a lista csak tanároknak érhető el!" }, 404 (nincs ilyen tanár)
export function getTeacherRatings(teacherId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetTeacherRatings();
  }
  return getJson(`/rating/teacher/${teacherId}`);
}

// Egy szakkör adatai a szerkesztő űrlaphoz.
// TODO-BACKEND: GET /api/szakkor/{id}  (már létezik; 404, ha nincs ilyen)
export function getClub(clubId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetClub(clubId);
  }
  return getJson(`/szakkor/${clubId}`);
}

// Új szakkör. clubData: { name, leiras, idopont, helyszin, maxLetszam, kategoria }
// TODO-BACKEND: POST /api/szakkor  (v11)
//   Kérés: clubData + "teacherId"
//   Siker: 201 Created + a szakkör
//   Hiba:  400/409 { "field": "name", "message": "Már létezik ilyen nevű szakkör!" } (a field a mezőnév), 403 (nem tanár)
export function createClub({ teacherId, clubData }) {
  if (USE_FAKE_BACKEND) {
    return fakeCreateClub(clubData);
  }
  return postJson('/szakkor', { ...clubData, teacherId });
}

// Szakkör módosítása (csak a saját szakköré).
// TODO-BACKEND: PUT /api/szakkor/{id}/update  (v11)
//   Kérés: clubData + "teacherId"; siker: 200 OK + a szakkör
//   Hiba:  400/409 { field, message } (pl. "maxLetszam": kevesebb, mint a jelenlegi jelentkezők), 403 (nem az övé), 404
export function updateClub({ clubId, teacherId, clubData }) {
  if (USE_FAKE_BACKEND) {
    return fakeUpdateClub(clubId, clubData);
  }
  return putJson(`/szakkor/${clubId}/update`, { ...clubData, teacherId });
}

// Szakkör törlése (a szerveren "soft delete").
// TODO-BACKEND: DELETE /api/szakkor/{id}/del?teacherId=3  (v11)  Siker: 204 No Content; hiba: 403, 404
export function deleteClub({ clubId, teacherId }) {
  if (USE_FAKE_BACKEND) {
    return fakeDeleteClub(clubId);
  }
  return deleteRequest(`/szakkor/${clubId}/del?teacherId=${teacherId}`);
}

// A felhasználók listája (csak tanár / admin kérheti).
// TODO-BACKEND: GET /api/users?actorId=3  (v12)
//   Siker: 200 OK + [{ "id": 4, "name": "Kovács Péter", "email": "...", "role": "DIAK", "banned": false, "createdAt": "2026-09-01T10:00:00" }]
//   Hiba:  403 { "message": "Ehhez a művelethez tanári jogosultság kell!" }
// TODO-BACKEND: a Figma-terv iskolánkénti listát és "Csatlakozási kérelmek" fület mutat; ehhez az adatbázisban nincs iskolatagság,
//   ezért itt minden felhasználó szerepel.
export function getUsers(actorId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetUsers();
  }
  return getJson(`/users?actorId=${actorId}`);
}

// Egy felhasználó módosítása. change: 'tanar' | 'diak' | 'tiltas' | 'feloldas'
// TODO-BACKEND: PUT /api/users/{id}/{tanar|diak|tiltas|feloldas}?actorId=3  (v12)
//   Siker: 200 OK + a módosított felhasználó
//   Hiba:  400 (saját fiók, rossz szerepkör), 403 (nem tanár / admin fiókja), 404, 409 (a tanárnak vannak szakkörei)
export function updateUser({ userId, actorId, change }) {
  if (USE_FAKE_BACKEND) {
    return fakeUpdateUser(userId, change);
  }
  return putJson(`/users/${userId}/${change}?actorId=${actorId}`, {});
}

// Felhasználó törlése (a szerveren "soft delete").
// TODO-BACKEND: DELETE /api/users/{id}/delete?actorId=3  (v12)  Siker: 204 No Content; hiba: mint fent
export function deleteUser({ userId, actorId }) {
  if (USE_FAKE_BACKEND) {
    return fakeDeleteUser(userId);
  }
  return deleteRequest(`/users/${userId}/delete?actorId=${actorId}`);
}

// A tanár hirdetményei (a törölteket a szerver nem adja vissza).
// TODO-BACKEND: GET /api/hirdetmeny/teacher/{teacherId}  (már létezik; v13: új "tipus" mező a válaszban)
//   Siker: 200 OK + [{ "id": 1, "title": "Zárt nap", "content": "...", "tipus": "FONTOS", "teacherId": 3, "schoolId": 1, "createdAt": "2026-10-01T10:00:00" }]
//   Új adatbázis-oszlop: hirdetmenyek.tipus (backend/migration_tipus.sql)
export function getTeacherNotices(teacherId) {
  if (USE_FAKE_BACKEND) {
    return fakeGetNotices();
  }
  return getJson(`/hirdetmeny/teacher/${teacherId}`);
}

// Új hirdetmény. noticeData: { title, content, tipus }
// TODO-BACKEND: POST /api/hirdetmeny  (v13)
//   Kérés: noticeData + "teacherId"
//   Siker: 201 Created + a hirdetmény
//   Hiba:  400 { "field": "title", "message": "A cím megadása kötelező!" } (a field a mezőnév), 403 (nem tanár)
// TODO-BACKEND: a Figma-terv célcsoportot, lejáratot és piszkozat állapotot is mutat; az adatbázisban ezek nincsenek.
export function createNotice({ teacherId, noticeData }) {
  if (USE_FAKE_BACKEND) {
    return fakeCreateNotice(noticeData);
  }
  return postJson('/hirdetmeny', { ...noticeData, teacherId });
}

// Hirdetmény módosítása (csak a saját hirdetményé).
// TODO-BACKEND: PUT /api/hirdetmeny/{id}  (v13)  Kérés: noticeData + "teacherId"  Siker: 200 OK + a hirdetmény; hiba: 400, 403, 404
export function updateNotice({ noticeId, teacherId, noticeData }) {
  if (USE_FAKE_BACKEND) {
    return fakeUpdateNotice(noticeId, noticeData);
  }
  return putJson(`/hirdetmeny/${noticeId}`, { ...noticeData, teacherId });
}

// Hirdetmény törlése (a szerveren "soft delete").
// TODO-BACKEND: DELETE /api/hirdetmeny/{id}?teacherId=3  (v13)  Siker: 204 No Content; hiba: 403, 404
export function deleteNotice({ noticeId, teacherId }) {
  if (USE_FAKE_BACKEND) {
    return fakeDeleteNotice(noticeId);
  }
  return deleteRequest(`/hirdetmeny/${noticeId}?teacherId=${teacherId}`);
}

// --- Fake adatok (csak USE_FAKE_BACKEND = true esetén) ---
// TODO-BACKEND: a fake blokkokkal együtt törölhető.

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000).toISOString().slice(0, 19);

const fakeApplications = [
  { id: 1, clubId: 1, clubName: 'Robotika', userId: 11, userName: 'Kovács Péter', userEmail: 'peter@iskola.hu', statusz: APPLICATION_STATUS.PENDING, jelentkezesDatum: minutesAgo(2) },
  { id: 2, clubId: 2, clubName: 'Programozás', userId: 12, userName: 'Szabó Anna', userEmail: 'anna@iskola.hu', statusz: APPLICATION_STATUS.PENDING, jelentkezesDatum: minutesAgo(15) },
  { id: 3, clubId: 3, clubName: 'Sakk', userId: 13, userName: 'Nagy Lilla', userEmail: 'lilla@iskola.hu', statusz: APPLICATION_STATUS.PENDING, jelentkezesDatum: minutesAgo(120) },
  { id: 4, clubId: 1, clubName: 'Robotika', userId: 14, userName: 'Tóth Bence', userEmail: 'bence@iskola.hu', statusz: APPLICATION_STATUS.PENDING, jelentkezesDatum: minutesAgo(190) },
  { id: 5, clubId: 2, clubName: 'Programozás', userId: 15, userName: 'Horváth Máté', userEmail: 'mate@iskola.hu', statusz: APPLICATION_STATUS.PENDING, jelentkezesDatum: minutesAgo(1600) },
  { id: 6, clubId: 3, clubName: 'Sakk', userId: 16, userName: 'Varga Dóra', userEmail: 'dora@iskola.hu', statusz: APPLICATION_STATUS.APPROVED, jelentkezesDatum: minutesAgo(5000) },
  { id: 7, clubId: 1, clubName: 'Robotika', userId: 17, userName: 'Kiss Gergő', userEmail: 'gergo@iskola.hu', statusz: APPLICATION_STATUS.REJECTED, jelentkezesDatum: minutesAgo(9000) },
];

async function fakeGetTeacherApplications() {
  await fakeDelay(400);
  return fakeApplications.map((application) => ({ ...application }));
}

async function fakeUpdateStatus(applicationId, statusz) {
  await fakeDelay(300);
  const application = fakeApplications.find(({ id }) => id === applicationId);
  if (application === undefined) {
    throw new ApiError('Nincs ilyen jelentkezés!', { status: 404 });
  }
  application.statusz = statusz;
  return { ...application };
}

const fakeClubs = [
  { id: 1, tanarNev: 'Tóth István', name: 'Robotika', leiras: 'Építs robotokat, programozz és versenyezz!', idopont: 'Kedd 15:00–17:00', helyszin: '204-es terem', maxLetszam: 20, kategoria: 'SZAKKOR' },
  { id: 2, tanarNev: 'Tóth István', name: 'Programozás', leiras: 'Python és web alapok.', idopont: 'Csütörtök 15:30–17:30', helyszin: '101-es terem', maxLetszam: 20, kategoria: 'SZAKKOR' },
  { id: 3, tanarNev: 'Tóth István', name: 'Sakk', leiras: 'Kezdőknek és haladóknak.', idopont: 'Péntek 14:30', helyszin: 'Könyvtár', maxLetszam: 2, kategoria: 'SZAKKOR' },
  { id: 4, tanarNev: 'Tóth István', name: 'Kosárlabda', leiras: 'Heti két edzés.', idopont: 'Hétfő 16:00–17:30', helyszin: 'Tornaterem', maxLetszam: 15, kategoria: 'SPORT' },
];

const fakeRatings = [
  { id: 1, clubId: 1, star: 5, opinion: 'Nagyszerű szakkör, rengeteget tanultam!', userName: 'Varga Dóra', szakkorName: 'Robotika', createdAt: '2026-10-02T10:00:00' },
  { id: 2, clubId: 1, star: 5, opinion: 'A robotépítés volt a kedvencem.', userName: 'Kovács Péter', szakkorName: 'Robotika', createdAt: '2026-09-28T10:00:00' },
  { id: 3, clubId: 1, star: 5, opinion: 'Jó hangulat, segítőkész tanár.', userName: 'Szabó Anna', szakkorName: 'Robotika', createdAt: '2026-09-20T10:00:00' },
  { id: 4, clubId: 1, star: 5, opinion: 'Kreatív feladatok.', userName: 'Tóth Bence', szakkorName: 'Robotika', createdAt: '2026-09-15T10:00:00' },
  { id: 5, clubId: 1, star: 4, opinion: 'Kicsit zsúfolt volt a terem.', userName: 'Nagy Lilla', szakkorName: 'Robotika', createdAt: '2026-09-10T10:00:00' },
  { id: 6, clubId: 2, star: 5, opinion: 'Végre értem a Pythont.', userName: 'Horváth Máté', szakkorName: 'Programozás', createdAt: '2026-10-01T10:00:00' },
  { id: 7, clubId: 2, star: 4, opinion: 'Jó tempó, több gyakorlás jöhetne.', userName: 'Kiss Gergő', szakkorName: 'Programozás', createdAt: '2026-09-25T10:00:00' },
  { id: 8, clubId: 2, star: 3, opinion: 'Néha túl gyors volt.', userName: 'Szabó Anna', szakkorName: 'Programozás', createdAt: '2026-09-18T10:00:00' },
  { id: 9, clubId: 3, star: 5, opinion: 'Mindenkinek ajánlom, aki szereti a sakkot.', userName: 'Varga Dóra', szakkorName: 'Sakk', createdAt: '2026-09-30T10:00:00' },
  { id: 10, clubId: 3, star: 4, opinion: 'Jó játékok, jó társaság.', userName: 'Nagy Lilla', szakkorName: 'Sakk', createdAt: '2026-09-22T10:00:00' },
];

async function fakeGetTeacherRatings() {
  await fakeDelay(400);
  return fakeRatings.map((rating) => ({ ...rating }));
}

// A foglalt helyek és az értékelések átlaga a fake jelentkezésekből és értékelésekből számolva (mint a szerveren)
function withOccupiedSeats(club) {
  const occupied = fakeApplications
    .filter(({ clubId, statusz }) => clubId === club.id && statusz !== APPLICATION_STATUS.REJECTED).length;
  const ratings = fakeRatings.filter(({ clubId }) => clubId === club.id);
  const average = ratings.reduce((total, { star }) => total + star, 0) / Math.max(1, ratings.length);
  return { ...club, jelentkezokSzama: occupied, atlagErtekeles: average, ertekelesekSzama: ratings.length };
}

async function fakeGetTeacherClubs() {
  await fakeDelay(400);
  return fakeClubs.map(withOccupiedSeats);
}

// Más tanárok szakkörei (csak a Tanárok statisztikához; ezeket a tanár nem kezelheti)
const fakeOtherClubs = [
  { id: 21, tanarNev: 'Varga Éva', name: 'Színjátszó', kategoria: 'SZAKKOR', idopont: 'Szerda 15:00–16:30', helyszin: 'Aula', maxLetszam: 18, jelentkezokSzama: 12, atlagErtekeles: 4.4, ertekelesekSzama: 6 },
  { id: 22, tanarNev: 'Varga Éva', name: 'Kézilabda', kategoria: 'SPORT', idopont: 'Kedd 16:00', helyszin: 'Tornaterem', maxLetszam: 16, jelentkezokSzama: 16, atlagErtekeles: 4.0, ertekelesekSzama: 4 },
  { id: 23, tanarNev: 'Kiss Gábor', name: 'Fotó', kategoria: 'SZAKKOR', idopont: 'Hétfő 14:30', helyszin: '102-es terem', maxLetszam: 12, jelentkezokSzama: 5, atlagErtekeles: 0, ertekelesekSzama: 0 },
];

async function fakeGetAllClubs() {
  await fakeDelay(400);
  return [...fakeClubs.map(withOccupiedSeats), ...fakeOtherClubs];
}

async function fakeGetClub(clubId) {
  await fakeDelay(300);
  const club = fakeClubs.find(({ id }) => id === clubId);
  if (club === undefined) {
    throw new ApiError('Nincs ilyen szakkör!', { status: 404 });
  }
  return withOccupiedSeats(club);
}

async function fakeCreateClub(clubData) {
  await fakeDelay(400);
  if (fakeClubs.some(({ name }) => name === clubData.name)) {
    throw new ApiError('Már létezik ilyen nevű szakkör!', { status: 409, field: 'name' });
  }
  const club = { id: Math.max(...fakeClubs.map(({ id }) => id)) + 1, ...clubData };
  fakeClubs.push(club);
  return withOccupiedSeats(club);
}

async function fakeUpdateClub(clubId, clubData) {
  await fakeDelay(400);
  const club = fakeClubs.find(({ id }) => id === clubId);
  if (club === undefined) {
    throw new ApiError('Nincs ilyen szakkör!', { status: 404 });
  }
  if (fakeClubs.some(({ id, name }) => id !== clubId && name === clubData.name)) {
    throw new ApiError('Már létezik ilyen nevű szakkör!', { status: 409, field: 'name' });
  }
  Object.assign(club, clubData);
  return withOccupiedSeats(club);
}

async function fakeDeleteClub(clubId) {
  await fakeDelay(300);
  const index = fakeClubs.findIndex(({ id }) => id === clubId);
  if (index === -1) {
    throw new ApiError('Nincs ilyen szakkör!', { status: 404 });
  }
  fakeClubs.splice(index, 1);
  return {};
}

const fakeUsers = [
  { id: 2, name: 'Tóth István', email: 'istvan@iskola.hu', role: 'TANAR', banned: false, createdAt: '2026-08-01T10:00:00' },
  { id: 11, name: 'Kovács Péter', email: 'peter@iskola.hu', role: 'DIAK', banned: false, createdAt: '2026-09-01T10:00:00' },
  { id: 12, name: 'Szabó Anna', email: 'anna@iskola.hu', role: 'DIAK', banned: false, createdAt: '2026-08-12T10:00:00' },
  { id: 13, name: 'Kiss Tamás', email: 'tamas@iskola.hu', role: 'SUPERADMIN', banned: false, createdAt: '2026-08-20T10:00:00' },
  { id: 14, name: 'Nagy Lilla', email: 'lilla@iskola.hu', role: 'DIAK', banned: true, createdAt: '2026-08-15T10:00:00' },
  { id: 15, name: 'Varga Éva', email: 'eva@iskola.hu', role: 'TANAR', banned: false, createdAt: '2026-08-02T10:00:00' },
];

const fakeNotices = [
  { id: 1, title: 'Fontos! A robotika szakkör elmarad', content: 'A jövő heti robotika szakkör tanári betegség miatt elmarad.', tipus: 'FONTOS', teacherId: 2, schoolId: 1, createdAt: '2026-09-12T10:00:00' },
  { id: 2, title: 'Informatika verseny', content: 'Iskolai programozó verseny október 10-én.', tipus: 'INFORMACIO', teacherId: 2, schoolId: 1, createdAt: '2026-09-10T10:00:00' },
  { id: 3, title: 'Dráma szakkör indul', content: 'Új szakkör indul csütörtökönként az aulában.', tipus: 'ESEMENY', teacherId: 2, schoolId: 1, createdAt: '2026-09-08T10:00:00' },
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

async function fakeGetNotices() {
  await fakeDelay(300);
  return fakeNotices.map((notice) => ({ ...notice }));
}

let nextFakeNoticeId = 100;

async function fakeCreateNotice(noticeData) {
  await fakeDelay(400);
  const notice = { id: nextFakeNoticeId += 1, ...noticeData, teacherId: 2, schoolId: 1, createdAt: new Date().toISOString().slice(0, 19) };
  fakeNotices.push(notice);
  return { ...notice };
}

async function fakeUpdateNotice(noticeId, noticeData) {
  await fakeDelay(400);
  const notice = fakeNotices.find(({ id }) => id === noticeId);
  if (notice === undefined) {
    throw new ApiError('Nincs ilyen hirdetmény!', { status: 404 });
  }
  Object.assign(notice, noticeData);
  return { ...notice };
}

async function fakeDeleteNotice(noticeId) {
  await fakeDelay(300);
  const index = fakeNotices.findIndex(({ id }) => id === noticeId);
  if (index === -1) {
    throw new ApiError('Nincs ilyen hirdetmény!', { status: 404 });
  }
  fakeNotices.splice(index, 1);
  return {};
}
