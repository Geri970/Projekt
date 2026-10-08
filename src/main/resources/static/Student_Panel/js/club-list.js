// club-list.js – a szakkörlista szűrése és rendezése (tiszta függvény, nem nyúl a DOM-hoz).

const SORTERS = {
  popularity: (a, b) => b.jelentkezokSzama - a.jelentkezokSzama,
  rating: (a, b) => (b.atlagErtekeles ?? 0) - (a.atlagErtekeles ?? 0),
  name: (a, b) => a.name.localeCompare(b.name, 'hu'),
};

// category: 'ALL' | 'SZAKKOR' | 'SPORT'; query: keresőszöveg; sort: a SORTERS egyik kulcsa
export function filterAndSortClubs(clubs, { category, query, sort }) {
  const normalizedQuery = query.toLowerCase();

  return clubs
    .filter((club) => category === 'ALL' || (club.kategoria ?? 'SZAKKOR') === category)
    .filter((club) => `${club.name} ${club.leiras ?? ''}`.toLowerCase().includes(normalizedQuery))
    .sort(SORTERS[sort] ?? SORTERS.popularity);
}

// A "Népszerű szakkörök" lista: a legtöbb jelentkezővel rendelkezők
export function getMostPopularClubs(clubs, count) {
  return [...clubs].sort(SORTERS.popularity).slice(0, count);
}

// --- A Szakkörök oldal szűrőinek lehetséges értékei (az adatokból) ---

const ANY = '';

// A nap az időpont első szava: "Kedd 15:00–17:00" -> "Kedd"
export function getClubDay(club) {
  return club.idopont.split(' ')[0];
}

export function getAvailableDays(clubs) {
  return [...new Set(clubs.map(getClubDay))];
}

export function getAvailablePlaces(clubs) {
  return [...new Set(clubs.map((club) => club.helyszin))].sort((a, b) => a.localeCompare(b, 'hu'));
}

// day / place: a kiválasztott érték, vagy üres szöveg = bármelyik
export function filterByDayAndPlace(clubs, { day, place }) {
  return clubs
    .filter((club) => day === ANY || getClubDay(club) === day)
    .filter((club) => place === ANY || club.helyszin === place);
}
