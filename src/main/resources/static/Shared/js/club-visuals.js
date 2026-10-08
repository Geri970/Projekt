// club-visuals.js – a szakkörkártyák ikonja, színátmenete és kategória-címkéje.
// A szerver ezeket nem küldi, ezért a név kulcsszavai és a kategória alapján döntünk.
// TODO-BACKEND (opcionális): ha a szakkör kap "ikon" és "szín" mezőt, ez a fájl törölhető.

const VISUALS_BY_KEYWORD = [
  { keywords: ['robot'], icon: 'chip', gradient: 'linear-gradient(135deg,#1e3a8a,#3b82f6)' },
  { keywords: ['program', 'kód', 'informatik'], icon: 'code', gradient: 'linear-gradient(135deg,#0f172a,#4f46e5)' },
  { keywords: ['labdarúg', 'foci', 'sport', 'kosár', 'röp'], icon: 'ball', gradient: 'linear-gradient(135deg,#166534,#4ade80)' },
];

const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg,#7c2d12,#fb923c)',
  'linear-gradient(135deg,#581c87,#c084fc)',
  'linear-gradient(135deg,#134e4a,#2dd4bf)',
  'linear-gradient(135deg,#831843,#f472b6)',
];

const CATEGORIES = {
  SPORT: { label: 'Sport', modifier: 'sport' },
  SZAKKOR: { label: 'Szakkör', modifier: 'club' },
};

export function getClubVisual(club) {
  const name = club.name.toLowerCase();
  const match = VISUALS_BY_KEYWORD.find(({ keywords }) => keywords.some((word) => name.includes(word)));

  if (match) {
    return { icon: match.icon, gradient: match.gradient };
  }
  return { icon: 'book', gradient: FALLBACK_GRADIENTS[club.id % FALLBACK_GRADIENTS.length] };
}

// Ismeretlen vagy hiányzó kategória esetén "Szakkör"
export function getCategory(club) {
  return CATEGORIES[club.kategoria] ?? CATEGORIES.SZAKKOR;
}
