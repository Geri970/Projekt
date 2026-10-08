// profile-summary.js – a Profil összesítője és jelvényei: a számok szerepkörönként (tiszta függvények) és az adatok betöltése.
// A diák a saját jelentkezéseit és értékeléseit, a tanár a szakköreit, jelentkezéseit és hirdetményeit látja.
// Ahol az adat nem töltődött be, az érték null ("–" jelenik meg, nem 0, mert az hamis szám lenne).

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { getClubs, getMyApplications, getMyRatings } from '../../Student_Panel/js/api.js';
import { getTeacherApplications, getTeacherClubs, getTeacherNotices } from '../../Teacher_Panel/js/api.js';
import { buildBadges } from './profile-badges.js';

const countByStatus = (applications, status) => applications.filter(({ statusz }) => statusz === status).length;

export function buildStudentStats(applications, ratings) {
  return [
    { label: 'Jelentkezésem', value: applications?.length ?? null },
    { label: 'Jóváhagyott', value: applications && countByStatus(applications, APPLICATION_STATUS.APPROVED) },
    { label: 'Döntésre vár', value: applications && countByStatus(applications, APPLICATION_STATUS.PENDING) },
    { label: 'Értékelésem', value: ratings?.length ?? null },
  ];
}

export function buildTeacherStats(clubs, applications, notices) {
  return [
    { label: 'Szakkörem', value: clubs?.length ?? null },
    { label: 'Jelentkezés hozzám', value: applications?.length ?? null },
    { label: 'Döntésre vár', value: applications && countByStatus(applications, APPLICATION_STATUS.PENDING) },
    { label: 'Hirdetményem', value: notices?.length ?? null },
  ];
}

// Egy betöltés eredménye: a sikeres értéke, a hibás null
const valueOrNull = (result) => (result.status === 'fulfilled' ? result.value : null);

const LOADERS = {
  TANAR: async (userId) => {
    const [clubs, applications, notices] = (await Promise.allSettled([
      getTeacherClubs(userId), getTeacherApplications(userId), getTeacherNotices(userId),
    ])).map(valueOrNull);
    return { stats: buildTeacherStats(clubs, applications, notices), data: { clubs, applications, notices } };
  },
  DIAK: async (userId) => {
    const [applications, ratings, clubs] = (await Promise.allSettled([
      getMyApplications(userId), getMyRatings(userId), getClubs(),
    ])).map(valueOrNull);
    return { stats: buildStudentStats(applications, ratings), data: { applications, ratings, clubs } };
  },
};

// Ismeretlen szerepkör (pl. admin, amíg nincs saját felülete) a diák számait kapja, mint a menüjét is.
// Visszaad: { stats: [{ label, value }], badges: [...] }
export async function loadProfileSummary({ role, id, createdAt }) {
  const { stats, data } = await (LOADERS[role] ?? LOADERS.DIAK)(id);
  return { stats, badges: buildBadges(role, { ...data, createdAt, now: Date.now() }) };
}
