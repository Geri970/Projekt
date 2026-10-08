// club-list.js – a tanári szakkörlista tiszta logikája (szűrés, számlálás). Nem nyúl a DOM-hoz.

export const ALL_CATEGORIES = 'ALL';

// Ismeretlen vagy hiányzó kategória esetén a szakkör "SZAKKOR"-nak számít (mint a szerveren)
function categoryOf(club) {
  return club.kategoria === 'SPORT' ? 'SPORT' : 'SZAKKOR';
}

// Pl. { clubs: 12, sports: 8 }
export function countCategories(clubs) {
  const sports = clubs.filter((club) => categoryOf(club) === 'SPORT').length;
  return { clubs: clubs.length - sports, sports };
}

// category: ALL_CATEGORIES, 'SZAKKOR' vagy 'SPORT'; query: a felső sávba írt szöveg (név vagy helyszín)
export function filterClubs(clubs, { category, query }) {
  const normalizedQuery = query.trim().toLowerCase();

  return clubs
    .filter((club) => category === ALL_CATEGORIES || categoryOf(club) === category)
    .filter((club) => normalizedQuery === ''
      || club.name.toLowerCase().includes(normalizedQuery)
      || club.helyszin.toLowerCase().includes(normalizedQuery))
    .sort((first, second) => first.name.localeCompare(second.name, 'hu'));
}
