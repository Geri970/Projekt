// application-list.js – a jelentkezések összekötése a szakkörökkel és szűrése (tiszta függvények, nem nyúlnak a DOM-hoz).

// Minden jelentkezéshez megkeressük a szakkört. Ha a szakkör közben törlődött, a jelentkezést nem mutatjuk.
// Eredmény: [{ application, club }], a legfrissebb jelentkezés elöl.
export function buildEntries(applications, clubs) {
  const clubsById = new Map(clubs.map((club) => [club.id, club]));

  return applications
    .filter((application) => clubsById.has(application.clubId))
    .map((application) => ({ application, club: clubsById.get(application.clubId) }))
    .sort((a, b) => b.application.jelentkezesDatum.localeCompare(a.application.jelentkezesDatum));
}

// category: 'ALL' | 'SZAKKOR' | 'SPORT'; query: keresőszöveg (a szakkör nevére)
export function filterEntries(entries, { category, query }) {
  const normalizedQuery = query.toLowerCase();

  return entries
    .filter(({ club }) => category === 'ALL' || (club.kategoria ?? 'SZAKKOR') === category)
    .filter(({ club }) => club.name.toLowerCase().includes(normalizedQuery));
}
