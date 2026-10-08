// stats-data.js – a statisztikai oldalak közös számításai (csempék, havi bontás, telítettség, értékelt szakkörök, megoszlás).
// Tiszta függvények: nem nyúlnak a DOM-hoz, ezért egyszerűen tesztelhetők.

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { formatRating } from '../../Shared/js/format.js';
import { toPercentSlices } from './percent.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Már', 'Ápr', 'Máj', 'Jún', 'Júl', 'Aug', 'Szep', 'Okt', 'Nov', 'Dec'];
const TREND_MONTH_COUNT = 6;
const TOP_RATED_COUNT = 5;

// --- Csempék ---

export function countByStatus(applications, status) {
  return applications.filter(({ statusz }) => statusz === status).length;
}

// Egy szakkör telítettsége százalékban (a foglalt helyek a létszámhoz képest, legfeljebb 100)
export function getFillPercent(club) {
  if (club.maxLetszam <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((club.jelentkezokSzama / club.maxLetszam) * 100));
}

// A szakkörök átlagos telítettsége (%), null, ha nincs szakkör
export function getAverageFill(clubs) {
  if (clubs.length === 0) {
    return null;
  }
  const sum = clubs.reduce((total, club) => total + getFillPercent(club), 0);
  return Math.round(sum / clubs.length);
}

// Az összes értékelés átlaga (a több értékelést kapott szakkör többet számít), null, ha még nincs értékelés
export function getAverageRating(clubs) {
  const rated = clubs.filter((club) => club.ertekelesekSzama > 0);
  const count = rated.reduce((total, club) => total + club.ertekelesekSzama, 0);
  if (count === 0) {
    return null;
  }
  const stars = rated.reduce((total, club) => total + club.atlagErtekeles * club.ertekelesekSzama, 0);
  return stars / count;
}

// --- Havi bontás ---

// Az utolsó hónapok (a mostani is) darabszámai: [{ key: '2026-09', label: 'Szep', <név>: szám }].
// counters: { név: (rekord) => igaz/hamis } – minden névhez azt számoljuk, hány rekord felel meg neki
// a rekord hónapjában. A mutatott időszakon kívüli rekordokat kihagyjuk.
export function countByMonth(records, getDate, counters, now = new Date(), monthCount = TREND_MONTH_COUNT) {
  const months = [];

  for (let back = monthCount - 1; back >= 0; back -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const empty = Object.fromEntries(Object.keys(counters).map((name) => [name, 0]));
    months.push({ key, label: MONTH_NAMES[date.getMonth()], ...empty });
  }

  records.forEach((record) => {
    const month = months.find(({ key }) => key === getDate(record).slice(0, 7));
    if (month === undefined) {
      return;
    }
    Object.entries(counters).forEach(([name, matches]) => {
      if (matches(record)) {
        month[name] += 1;
      }
    });
  });
  return months;
}

// Jelentkezések havonta: total = beérkezett, approved = ezek közül a jóváhagyottak
export function getMonthlyApplications(applications, now = new Date()) {
  return countByMonth(applications, ({ jelentkezesDatum }) => jelentkezesDatum, {
    total: () => true,
    approved: ({ statusz }) => statusz === APPLICATION_STATUS.APPROVED,
  }, now);
}

// --- Telítettség szakkörönként ---

// Az összes szakkör telítettsége sáv-elemekként, a legtelítettebb elöl
export function getFillBars(clubs) {
  return clubs
    .map((club) => ({ name: club.name, percent: getFillPercent(club) }))
    .sort((first, second) => second.percent - first.percent)
    .map(({ name, percent }) => ({
      name,
      percent,
      valueText: `${percent}%`,
      ariaLabel: `${name}: ${percent}% telítettség`,
    }));
}

// Összes férőhely és ebből a foglalt helyek száma
export function getCapacityTotals(clubs) {
  return {
    capacity: clubs.reduce((total, club) => total + club.maxLetszam, 0),
    occupied: clubs.reduce((total, club) => total + club.jelentkezokSzama, 0),
  };
}

// A pirula színe a telítettségből: ennyi % felett már "szűkül" a hely (sárga), tele: piros
const FILL_WARNING_FROM = 70;

function getFillTone(percent) {
  if (percent >= 100) {
    return 'danger';
  }
  return percent >= FILL_WARNING_FROM ? 'warning' : 'success';
}

// Szakkörönként egy táblázatsor: név, kategória, időpont, jóváhagyott, függőben, férőhely, telítettség
export function getClubTableRows(clubs, applications) {
  return [...clubs]
    .sort((first, second) => getFillPercent(second) - getFillPercent(first))
    .map((club) => {
      const own = applications.filter(({ clubId }) => clubId === club.id);
      const percent = getFillPercent(club);
      return [
        { text: club.name, header: true },
        isSport(club) ? 'Sport' : 'Szakkör',
        club.idopont,
        countByStatus(own, APPLICATION_STATUS.APPROVED),
        countByStatus(own, APPLICATION_STATUS.PENDING),
        `${club.jelentkezokSzama} / ${club.maxLetszam}`,
        { text: `${percent}%`, pill: getFillTone(percent) },
      ];
    });
}

// --- Legjobban és legrosszabbul értékelt szakkörök ---

// Csak az értékelt szakkörök. direction: 'best' (átlag szerint csökkenő) vagy 'worst' (növekvő);
// döntetlennél a több értékelést kapott szakkör kerül előre. A sorok a táblázatba készek.
export function getRatedClubRows(clubs, applications, direction = 'best') {
  const sign = direction === 'best' ? 1 : -1;

  return clubs
    .filter((club) => club.ertekelesekSzama > 0)
    .sort((first, second) => sign * (second.atlagErtekeles - first.atlagErtekeles)
      || second.ertekelesekSzama - first.ertekelesekSzama)
    .slice(0, TOP_RATED_COUNT)
    .map((club, index) => {
      const participants = countByStatus(
        applications.filter(({ clubId }) => clubId === club.id),
        APPLICATION_STATUS.APPROVED,
      );
      const percent = getFillPercent(club);
      return [
        index + 1,
        { text: club.name, header: true },
        `${formatRating(club.atlagErtekeles)} (${club.ertekelesekSzama})`,
        `${participants} fő`,
        { text: `${percent}%`, pill: getFillTone(percent) },
      ];
    });
}

// --- Szakkör vs. sport ---

export function isSport(club) {
  return club.kategoria === 'SPORT';
}

// A jelentkezések megoszlása kategória szerint: { total, slices: [{ name, percent }] }
export function getCategoryShare(clubs) {
  const sportCount = clubs.filter(isSport)
    .reduce((total, club) => total + club.jelentkezokSzama, 0);
  const clubCount = clubs.filter((club) => !isSport(club))
    .reduce((total, club) => total + club.jelentkezokSzama, 0);

  return {
    total: sportCount + clubCount,
    slices: toPercentSlices([
      { name: 'Szakkörök', count: clubCount },
      { name: 'Sportok', count: sportCount },
    ]),
  };
}

// --- Exportálás ---

// Szakkörönként egy sor a CSV-hez
export function getClubRows(clubs, applications) {
  return clubs.map((club) => {
    const own = applications.filter(({ clubId }) => clubId === club.id);
    return {
      name: club.name,
      category: isSport(club) ? 'Sport' : 'Szakkör',
      capacity: club.maxLetszam,
      active: club.jelentkezokSzama,
      approved: countByStatus(own, APPLICATION_STATUS.APPROVED),
      pending: countByStatus(own, APPLICATION_STATUS.PENDING),
      rejected: countByStatus(own, APPLICATION_STATUS.REJECTED),
      fillPercent: getFillPercent(club),
      rating: club.ertekelesekSzama > 0 ? club.atlagErtekeles : '',
      ratingCount: club.ertekelesekSzama ?? 0,
    };
  });
}
