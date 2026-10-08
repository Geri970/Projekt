// stats-data-ratings.js – az "Értékelések" statisztikai oldal számításai (tiszta függvények).
// Az egyes értékelések (csillag, vélemény) a GET /api/rating/teacher/{teacherId} válaszából jönnek.

const STARS = [5, 4, 3, 2, 1];
const LATEST_OPINION_COUNT = 5;

// Az értékelések átlaga (null, ha nincs értékelés)
export function getAverageStars(ratings) {
  if (ratings.length === 0) {
    return null;
  }
  return ratings.reduce((total, { star }) => total + star, 0) / ratings.length;
}

// Az 5 csillagos értékelések aránya százalékban (null, ha nincs értékelés)
export function getFiveStarPercent(ratings) {
  if (ratings.length === 0) {
    return null;
  }
  return Math.round((ratings.filter(({ star }) => star === 5).length / ratings.length) * 100);
}

// Hány szakkör kapott legalább egy értékelést: { rated, total }
export function getRatedClubCount(clubs, ratings) {
  const ratedIds = new Set(ratings.map(({ clubId }) => clubId));
  return { rated: clubs.filter(({ id }) => ratedIds.has(id)).length, total: clubs.length };
}

// Csillageloszlás sáv-elemekként: 5-től 1-ig, a sáv hossza az értékelések arányát mutatja
export function getStarBars(ratings) {
  return STARS.map((star) => {
    const count = ratings.filter((rating) => rating.star === star).length;
    const percent = ratings.length === 0 ? 0 : Math.round((count / ratings.length) * 100);
    return {
      name: `${star} csillag`,
      percent,
      valueText: `${count} (${percent}%)`,
      ariaLabel: `${star} csillagos értékelés: ${count} darab, ${percent}%`,
    };
  });
}

// A legutóbbi vélemények (legfrissebb elöl)
export function getLatestOpinions(ratings) {
  return [...ratings]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .slice(0, LATEST_OPINION_COUNT);
}
