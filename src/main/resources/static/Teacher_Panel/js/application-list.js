// application-list.js – a tanári jelentkezéslista tiszta logikája (szűrés, számlálás). Nem nyúl a DOM-hoz.

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';

export const ALL_CLUBS = 'ALL';

// Az állapotonkénti darabszámok, pl. { FUGGOBEN: 14, JOVAHAGYVA: 152, ELUTASITVA: 12 }
export function countByStatus(applications) {
  const counts = Object.fromEntries(Object.values(APPLICATION_STATUS).map((status) => [status, 0]));
  applications.forEach(({ statusz }) => {
    if (statusz in counts) {
      counts[statusz] += 1;
    }
  });
  return counts;
}

// A szakkörök egyszer, név szerint rendezve (a legördülőhöz)
export function listClubs(applications) {
  const clubsById = new Map(applications.map(({ clubId, clubName }) => [clubId, clubName]));
  return [...clubsById]
    .map(([id, name]) => ({ id, name }))
    .sort((first, second) => first.name.localeCompare(second.name, 'hu'));
}

// status: a megjelenített fül; clubId: ALL_CLUBS vagy egy szakkör azonosítója; query: a keresőbe írt szöveg
export function filterApplications(applications, { status, clubId, query }) {
  const normalizedQuery = query.trim().toLowerCase();

  return applications
    .filter((application) => application.statusz === status)
    .filter((application) => clubId === ALL_CLUBS || application.clubId === clubId)
    .filter((application) => normalizedQuery === ''
      || application.userName.toLowerCase().includes(normalizedQuery)
      || application.clubName.toLowerCase().includes(normalizedQuery))
    // A legújabb jelentkezés elöl (az ISO dátum szövegként is helyesen rendezhető)
    .sort((first, second) => second.jelentkezesDatum.localeCompare(first.jelentkezesDatum));
}
