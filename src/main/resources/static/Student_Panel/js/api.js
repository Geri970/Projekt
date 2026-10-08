// api.js (Student_Panel) – a diák felület szerverhívásai.
// Az oldalak csak az itt exportált függvényeket ismerik, a fetch részletei nem.

import { USE_FAKE_BACKEND } from '../../Shared/js/config.js';
import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { ApiError, getJson, postJson, deleteRequest, fakeDelay } from '../../Shared/js/http.js';

export { ApiError };


// Statisztikák a főoldali bannerhez.
// TODO-BACKEND: GET /api/dashboard  (már létezik)
//   Siker: 200 OK + { "users": 245, "schools": 3, "clubs": 12, "registrations": 178, "announcements": 4, ... }
export function getDashboard() {
  return USE_FAKE_BACKEND ? fakeGetDashboard() : getJson('/dashboard');
}

// Az összes szakkör (a törölteket a szerver már kiszűri).
// Back-end: GET /api/szakkor
//   Siker: 200 OK + [ { "id", "name", "leiras", "idopont", "helyszin", "maxLetszam", "jelentkezokSzama",
//                       "atlagErtekeles" (null, ha nincs értékelés), "ertekelesekSzama", "tanarNev", "kategoria": "SZAKKOR" | "SPORT" } ]
export function getClubs() {
  return USE_FAKE_BACKEND ? fakeGetClubs() : getJson('/szakkor');
}

// Egy szakkör részletei.
// Back-end: GET /api/szakkor/{id}  – ugyanaz a forma, mint a listában.
//   Hiba: 404 + { "message": "Nincs ilyen szakkör!" }
// TODO-BACKEND (később, opcionális): "kezdes", "korosztaly", "jelentkezesMod", "feltetelek", "kovetkezoAlkalmak" –
//   ezek nincsenek az adatbázisban, ezért a részletek oldal ezeket a részeket elrejti.
export function getClub(clubId) {
  return USE_FAKE_BACKEND ? fakeGetClub(clubId) : getJson(`/szakkor/${clubId}`);
}

// Egy szakkör értékelései.
// TODO-BACKEND: GET /api/rating/szakkor/{id}  (már létezik)
//   Siker: 200 OK + [ { "id", "clubId", "star": 5, "opinion": "...", "userName": "Anna", "szakkorName": "Robotika", "createdAt": "2025-06-12T10:00:00" } ]
export function getClubRatings(clubId) {
  return USE_FAKE_BACKEND ? fakeGetClubRatings(clubId) : getJson(`/rating/szakkor/${clubId}`);
}

// A bejelentkezett diák értékelései.
// Back-end: GET /api/rating/user/{userId}
//   Siker: 200 OK + [ { "id", "clubId", "star", "opinion", "userName", "szakkorName", "createdAt" } ]
export function getMyRatings(userId) {
  return USE_FAKE_BACKEND ? fakeGetMyRatings(userId) : getJson(`/rating/user/${userId}`);
}

// Értékelés küldése. Paraméter: { userId, clubId, star, opinion }
// Back-end: POST /api/rating
//   Kérés (JSON):  { "userId": 2, "clubId": 5, "star": 4, "opinion": "..." }
//   Siker:         201 Created + a mentett értékelés (mint a listában)
//   Hiba:          400 (hibás csillag / vélemény; "field": "star" | "opinion"), 403 (nem jelentkezett a szakkörre),
//                  404 (nincs felhasználó / szakkör), 409 (már értékelte) + { "field", "message" }
export function createRating({ userId, clubId, star, opinion }) {
  if (USE_FAKE_BACKEND) {
    return fakeCreateRating({ userId, clubId, star, opinion });
  }
  return postJson('/rating', { userId, clubId, star, opinion });
}

// A legfrissebb hirdetmény (vagy null, ha nincs).
// TODO-BACKEND: GET /api/hirdetmeny  (már létezik)
//   Siker: 200 OK + [ { "id", "title", "content", "teacherId", "schoolId", "createdAt": "2025-09-08T10:00:00" } ]
//   Később: a diák csak a saját iskolájának hirdetményeit lássa (GET /api/hirdetmeny/school/{id}).
export async function getLatestNotice() {
  const notices = USE_FAKE_BACKEND ? await fakeGetNotices() : await getJson('/hirdetmeny');
  const newestFirst = [...notices].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return newestFirst[0] ?? null;
}

// A bejelentkezett diák jelentkezései.
// TODO-BACKEND: GET /api/jelentkezes/user/{userId}  (már létezik)
//   Siker: 200 OK + [ { "id", "userId", "clubId", "jelentkezesDatum" } ]
//   HIÁNYZIK: "statusz": "JOVAHAGYVA" | "FUGGOBEN" | "ELUTASITVA" – a jelentkezesek táblában nincs állapot oszlop.
//   Hiányában minden jelentkezés "Jelentkezve" állapotú. A szakkör nevét a front-end a szakkörlistából párosítja.
export function getMyApplications(userId) {
  return USE_FAKE_BACKEND ? fakeGetMyApplications(userId) : getJson(`/jelentkezes/user/${userId}`);
}

// Jelentkezés egy szakkörre. Paraméter: { userId, clubId }
// Back-end: POST /api/jelentkezes
//   Kérés (JSON):  { "userId": 1, "clubId": 5 }
//   Siker:         201 Created + a mentett jelentkezés ({ "id", "userId", "clubId", "jelentkezesDatum" })
//   Hiba:          404 (nincs ilyen felhasználó / szakkör), 403 (tiltott), 409 (már jelentkezett / betelt) + { "message": "..." }
export async function applyToClub({ userId, clubId }) {
  if (USE_FAKE_BACKEND) {
    return fakeApplyToClub({ userId, clubId });
  }
  const saved = await postJson('/jelentkezes', { userId, clubId });
  if (!saved.id) {
    throw new ApiError('A jelentkezés nem sikerült.');
  }
  return saved;
}

// Jelentkezés visszavonása. Paraméter: { applicationId, userId }
// Back-end: DELETE /api/jelentkezes/{id}?userId={userId}
//   Siker: 204 No Content
//   Hiba:  404 (nincs ilyen jelentkezés), 403 (nem a sajátja) + { "message": "..." }
// TODO-BACKEND: a userId lekérdezési paraméter csak addig kell, amíg nincs bejelentkezési token (JWT);
//   utána a szerver a tokenből tudja, ki kéri a törlést.
export function cancelApplication({ applicationId, userId }) {
  if (USE_FAKE_BACKEND) {
    return fakeCancelApplication({ applicationId, userId });
  }
  return deleteRequest(`/jelentkezes/${applicationId}?userId=${userId}`);
}

// ==========================================================================
// TODO-BACKEND: az alábbi "fake" blokk törlendő, ha kész a szerver.
// A szerver viselkedését utánozza. Az adatok csak az oldal újratöltéséig élnek.
// Az "diak" (id: 1) felhasználónak vannak jelentkezései, az újonnan regisztráltaknak nincs.
// ==========================================================================
const FAKE_DELAY_MS = 500;

const fakeClubs = [
  { id: 1, name: 'Robotika', kategoria: 'SZAKKOR', leiras: 'Építs robotokat, programozz és versenyezz!', idopont: 'Kedd 15:00–17:00', helyszin: '204-es terem', maxLetszam: 20, jelentkezokSzama: 16, atlagErtekeles: 4.8, ertekelesekSzama: 24,
    tanarNev: 'Tóth István', kezdes: '2025-09-16', korosztaly: '9–12. évfolyam', jelentkezesMod: 'Tanári jóváhagyással',
    feltetelek: ['Saját laptop javasolt', 'Rendszeres részvétel', 'Előképzettség nem kell'],
    kovetkezoAlkalmak: [
      { datum: '2025-09-30', tema: 'Szenzorok és motorvezérlés', idopont: '15:00–17:00' },
      { datum: '2025-10-07', tema: 'Vonalkövető robot építése', idopont: '15:00–17:00' },
      { datum: '2025-10-14', tema: 'Csapatmunka: versenyfeladat', idopont: '15:00–17:00' },
    ] },
  { id: 2, name: 'Programozás', kategoria: 'SZAKKOR', leiras: 'Webfejlesztés, Python és játékfejlesztés', idopont: 'Csütörtök 15:30–17:30', helyszin: '101-es terem', maxLetszam: 20, jelentkezokSzama: 12, atlagErtekeles: 4.6, ertekelesekSzama: 18, tanarNev: 'Kovács Réka' },
  { id: 3, name: 'Labdarúgás', kategoria: 'SPORT', leiras: 'Csapatjáték, kondicionálás', idopont: 'Szerda 16:00–17:30', helyszin: 'Tornaterem', maxLetszam: 25, jelentkezokSzama: 22, atlagErtekeles: 4.7, ertekelesekSzama: 31 },
  { id: 4, name: 'Sakk', kategoria: 'SZAKKOR', leiras: 'Stratégia, taktika, versenyfelkészítés', idopont: 'Péntek 14:30–16:00', helyszin: '12-es terem', maxLetszam: 16, jelentkezokSzama: 12, atlagErtekeles: 4.9, ertekelesekSzama: 12 },
  { id: 5, name: 'Művészeti', kategoria: 'SZAKKOR', leiras: 'Rajz, festés és kreatív alkotás', idopont: 'Hétfő 15:00–16:30', helyszin: 'Rajzterem', maxLetszam: 18, jelentkezokSzama: 18, atlagErtekeles: 4.5, ertekelesekSzama: 15 },
  { id: 6, name: 'Kosárlabda', kategoria: 'SPORT', leiras: 'Technika, csapatjáték, mérkőzések', idopont: 'Kedd 16:30–18:00', helyszin: 'Tornaterem', maxLetszam: 20, jelentkezokSzama: 9, atlagErtekeles: 4.4, ertekelesekSzama: 10 },
  { id: 7, name: 'Színjátszó', kategoria: 'SZAKKOR', leiras: 'Színpadi játék, improvizáció és előadások', idopont: 'Szerda 15:00–16:30', helyszin: 'Aula', maxLetszam: 15, jelentkezokSzama: 7, atlagErtekeles: 4.6, ertekelesekSzama: 9 },
  { id: 8, name: 'Úszás', kategoria: 'SPORT', leiras: 'Technikai edzés és állóképesség', idopont: 'Péntek 15:30–17:00', helyszin: 'Uszoda', maxLetszam: 12, jelentkezokSzama: 11, atlagErtekeles: 4.8, ertekelesekSzama: 14 },
  { id: 9, name: 'Fotó', kategoria: 'SZAKKOR', leiras: 'Fényképezés, képszerkesztés', idopont: 'Hétfő 16:00–17:30', helyszin: '101-es terem', maxLetszam: 14, jelentkezokSzama: 5, atlagErtekeles: 4.3, ertekelesekSzama: 6 },
];

const fakeApplications = [
  { id: 1, userId: 1, clubId: 1, statusz: APPLICATION_STATUS.APPROVED, jelentkezesDatum: '2025-09-02T14:10:00' },
  { id: 2, userId: 1, clubId: 2, statusz: APPLICATION_STATUS.PENDING, jelentkezesDatum: '2025-09-03T09:30:00' },
  { id: 3, userId: 1, clubId: 4, statusz: APPLICATION_STATUS.APPROVED, jelentkezesDatum: '2025-09-04T11:45:00' },
];

const fakeNotices = [
  { id: 1, title: 'Robotika szakkör', content: 'A robotika szakkör pénteken 14:00-kor lesz megtartva a 204-es teremben. Ne felejtsd el a saját laptopodat!', teacherId: 2, schoolId: 1, createdAt: '2025-09-08T10:00:00' },
  { id: 2, title: 'Régi hirdetmény', content: 'Ezt nem szabad megjeleníteni, mert van újabb.', teacherId: 2, schoolId: 1, createdAt: '2025-08-30T10:00:00' },
];

async function fakeGetDashboard() {
  await fakeDelay(FAKE_DELAY_MS);
  return { users: 245, schools: 3, clubs: fakeClubs.length, registrations: 178, announcements: fakeNotices.length };
}

async function fakeGetClub(clubId) {
  const club = (await fakeGetClubs()).find((candidate) => candidate.id === clubId);
  if (!club) {
    throw new ApiError('Ez a szakkör nem található.', { status: 404 });
  }
  return club;
}

async function fakeGetClubs() {
  await fakeDelay(FAKE_DELAY_MS);
  return fakeClubs.map((club) => ({ ...club }));
}

const fakeRatings = [
  { id: 1, clubId: 1, szakkorName: 'Robotika', userId: 100, star: 5, opinion: 'Nagyon jó hangulat, sokat tanultam a programozásról. Ajánlom mindenkinek, aki szereti a technikát.', userName: 'Anna K.', createdAt: '2025-06-12T10:00:00' },
  { id: 2, clubId: 1, szakkorName: 'Robotika', userId: 101, star: 4, opinion: 'Izgalmas feladatok, a tanár mindig segít. Néha kevés az alkatrész, de megoldjuk.', userName: 'Bence N.', createdAt: '2025-05-28T16:20:00' },
  { id: 3, clubId: 2, szakkorName: 'Programozás', userId: 102, star: 5, opinion: 'Sok gyakorlat, kevés elmélet. Pont ez kellett.', userName: 'Dóra P.', createdAt: '2025-06-02T09:10:00' },
  { id: 4, clubId: 4, szakkorName: 'Sakk', userId: 1, star: 5, opinion: 'Remek taktikai feladatok, jó közösség.', userName: 'diak', createdAt: '2025-09-20T15:00:00' },
];

async function fakeGetClubRatings(clubId) {
  await fakeDelay(FAKE_DELAY_MS);
  return fakeRatings.filter((rating) => rating.clubId === clubId);
}

async function fakeGetMyRatings(userId) {
  await fakeDelay(FAKE_DELAY_MS);
  return fakeRatings.filter((rating) => rating.userId === userId).map((rating) => ({ ...rating }));
}

async function fakeCreateRating({ userId, clubId, star, opinion }) {
  await fakeDelay(FAKE_DELAY_MS);

  const club = fakeClubs.find((candidate) => candidate.id === clubId);
  if (!club) {
    throw new ApiError('Nincs ilyen szakkör!', { status: 404 });
  }
  if (!fakeApplications.some((application) => application.userId === userId && application.clubId === clubId
    && application.statusz === APPLICATION_STATUS.APPROVED)) {
    throw new ApiError('Csak olyan szakkört értékelhetsz, amire a jelentkezésedet jóváhagyták!', { status: 403 });
  }
  if (fakeRatings.some((rating) => rating.userId === userId && rating.clubId === clubId)) {
    throw new ApiError('Már értékelted ezt a szakkört!', { status: 409 });
  }

  const saved = {
    id: Math.max(0, ...fakeRatings.map((rating) => rating.id)) + 1,
    clubId,
    szakkorName: club.name,
    userId,
    star,
    opinion,
    userName: 'Te',
    createdAt: new Date().toISOString().slice(0, 19),
  };
  fakeRatings.push(saved);
  return saved;
}

async function fakeGetNotices() {
  await fakeDelay(FAKE_DELAY_MS);
  return fakeNotices;
}

async function fakeGetMyApplications(userId) {
  await fakeDelay(FAKE_DELAY_MS);
  return fakeApplications.filter((application) => application.userId === userId).map((application) => ({ ...application }));
}

async function fakeCancelApplication({ applicationId, userId }) {
  await fakeDelay(FAKE_DELAY_MS);

  const index = fakeApplications.findIndex((application) => application.id === applicationId);
  if (index === -1) {
    throw new ApiError('Nincs ilyen jelentkezés!', { status: 404 });
  }
  if (fakeApplications[index].userId !== userId) {
    throw new ApiError('Ez nem a te jelentkezésed!', { status: 403 });
  }

  const [removed] = fakeApplications.splice(index, 1);
  const club = fakeClubs.find((candidate) => candidate.id === removed.clubId);
  club.jelentkezokSzama -= 1;
}

async function fakeApplyToClub({ userId, clubId }) {
  await fakeDelay(FAKE_DELAY_MS);

  const club = fakeClubs.find((candidate) => candidate.id === clubId);
  if (!club) {
    throw new ApiError('Nincs ilyen szakkör!', { status: 404 });
  }
  if (fakeApplications.some((application) => application.userId === userId && application.clubId === clubId)) {
    throw new ApiError('Már jelentkeztél erre a szakkörre!', { status: 409 });
  }
  if (club.jelentkezokSzama >= club.maxLetszam) {
    throw new ApiError('A szakkör betelt!', { status: 409 });
  }

  const saved = {
    id: Math.max(0, ...fakeApplications.map((application) => application.id)) + 1,
    userId,
    clubId,
    statusz: APPLICATION_STATUS.PENDING,
    jelentkezesDatum: new Date().toISOString().slice(0, 19),
  };
  fakeApplications.push(saved);
  club.jelentkezokSzama += 1;
  return saved;
}
