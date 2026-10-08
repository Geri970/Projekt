// profile-badges.js – a jelvények: tiszta függvények, a DOM-hoz nem nyúlnak.
// A jelvény a meglévő adatokból számolódik (nincs külön tárolás): mindegyiknek van egy mérőszáma (current) és egy célja (goal).
// Ha a mérőszámhoz kellő adat nem töltődött be, a current null (a jelvény zárt marad, a számláló "–").

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const isApproved = ({ statusz }) => statusz === APPLICATION_STATUS.APPROVED;

// A jóváhagyott jelentkezések szakkörei (a jelentkezés csak a szakkör azonosítóját tartalmazza, a kategóriát a szakkörlistából párosítjuk)
function getApprovedClubs({ applications, clubs }) {
  const approvedIds = new Set(applications.filter(isApproved).map(({ clubId }) => clubId));
  return clubs.filter(({ id }) => approvedIds.has(id));
}

// goal: ennyi kell a megszerzéséhez (a folyamatjelző és a szöveg is ebből számol – csak ezt kell átírni);
// hint(goal): a jelvény leírása, a célszámot a goal adja; glyph: az ikon (avatars.svg); color: az avatar-színek egyike (a megszerzett jelvény színe);
// needs: az adatforrások, amik nélkül a mérőszám nem számolható; measure: a mérőszám kiszámítása
// A jelvények módosítása: JELVENYEK-ATIRASA.txt
const STUDENT_BADGES = [
  { key: 'enthusiast', title: 'Lelkes', hint: (goal) => `Legalább ${goal} szakkörben vagy tag`, glyph: 'bolt', color: 'orange', goal: 4,
    needs: ['applications', 'clubs'], measure: (data) => getApprovedClubs(data).length },
  { key: 'versatile', title: 'Sokoldalú', hint: () => 'Szakkörnek és sportnak is tagja vagy', glyph: 'palette', color: 'purple', goal: 2,
    needs: ['applications', 'clubs'], measure: (data) => new Set(getApprovedClubs(data).map(({ kategoria }) => kategoria)).size },
  { key: 'sporty', title: 'Sportoló', hint: (goal) => `Legalább ${goal} sportszakkörnek vagy tagja`, glyph: 'dumbbell', color: 'green', goal: 1,
    needs: ['applications', 'clubs'], measure: (data) => getApprovedClubs(data).filter(({ kategoria }) => kategoria === 'SPORT').length },
  { key: 'critic', title: 'Véleményvezér', hint: (goal) => `${goal} szakkört értékeltél`, glyph: 'speech', color: 'teal', goal: 3,
    needs: ['ratings'], measure: ({ ratings }) => ratings.length },
  { key: 'initiator', title: 'Kezdeményező', hint: (goal) => `${goal} szakkörre jelentkeztél`, glyph: 'rocket', color: 'red', goal: 5,
    needs: ['applications'], measure: ({ applications }) => applications.length },
  { key: 'veteran', title: 'Törzstag', hint: (goal) => `${goal} napja vagy a rendszerben`, glyph: 'medal', color: 'blue', goal: 30, unit: ' nap',
    needs: ['createdAt', 'now'], measure: ({ createdAt, now }) => Math.max(0, Math.floor((now - Date.parse(createdAt)) / MS_PER_DAY)) },
];

const TEACHER_BADGES = [
  { key: 'keeper', title: 'Szakkörgazda', hint: (goal) => `${goal} szakkört vezetsz`, glyph: 'book', color: 'blue', goal: 3,
    needs: ['clubs'], measure: ({ clubs }) => clubs.length },
  { key: 'fullHouse', title: 'Telt ház', hint: (goal) => `${goal} szakköröd megtelt`, glyph: 'trophy', color: 'orange', goal: 1,
    needs: ['clubs'], measure: ({ clubs }) => clubs.filter((club) => club.maxLetszam > 0 && club.jelentkezokSzama >= club.maxLetszam).length },
  { key: 'popular', title: 'Közkedvelt', hint: (goal) => `${goal} értékelést kaptak a szakköreid`, glyph: 'star', color: 'pink', goal: 10,
    needs: ['clubs'], measure: ({ clubs }) => clubs.reduce((total, club) => total + (club.ertekelesekSzama ?? 0), 0) },
  { key: 'decider', title: 'Döntéshozó', hint: (goal) => `${goal} jelentkezésről döntöttél`, glyph: 'gavel', color: 'green', goal: 10,
    needs: ['applications'], measure: ({ applications }) => applications.filter(({ statusz }) => statusz !== APPLICATION_STATUS.PENDING).length },
  { key: 'herald', title: 'Hírvivő', hint: (goal) => `${goal} hirdetményt írtál`, glyph: 'bullhorn', color: 'teal', goal: 3,
    needs: ['notices'], measure: ({ notices }) => notices.length },
];

const BADGES_BY_ROLE = { TANAR: TEACHER_BADGES, DIAK: STUDENT_BADGES };

// data: az adatforrások (null = nem töltődött be). Visszaad: [{ key, title, hint, glyph, color, goal, unit, current, earned }]
// Ismeretlen szerepkör (pl. admin) a diák jelvényeit kapja, mint a menüjét és az összesítőjét is.
export function buildBadges(role, data) {
  return (BADGES_BY_ROLE[role] ?? STUDENT_BADGES).map(({ needs, measure, hint, unit = '', ...badge }) => {
    const current = needs.every((source) => data[source] != null) ? measure(data) : null;
    return { ...badge, hint: hint(badge.goal), unit, current, earned: current !== null && current >= badge.goal };
  });
}
