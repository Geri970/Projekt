// stats-data-applications.js – a "Jelentkezések" statisztikai oldal számításai (tiszta függvények).

import { APPLICATION_STATUS, getStatusView } from '../../Shared/js/application-status.js';
import { countByStatus } from './stats-data.js';
import { toPercentSlices } from './percent.js';

const WEEKDAY_NAMES = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];

// A jelentkezések megoszlása állapot szerint a kördiagramhoz: { total, slices: [{ name, percent }] }
export function getStatusShare(applications) {
  const statuses = [APPLICATION_STATUS.PENDING, APPLICATION_STATUS.APPROVED, APPLICATION_STATUS.REJECTED];
  return {
    total: applications.length,
    slices: toPercentSlices(statuses.map((status) => ({
      name: getStatusView({ statusz: status }).label,
      count: countByStatus(applications, status),
    }))),
  };
}

// Elutasítási arány szakkörönként (csak azok a szakkörök, ahová érkezett jelentkezés), a legmagasabb elöl.
// A sáv hossza az elutasítottak aránya a szakkör jelentkezéseihez képest.
export function getRejectionBars(clubs, applications) {
  return clubs
    .map((club) => {
      const own = applications.filter(({ clubId }) => clubId === club.id);
      return { name: club.name, total: own.length, rejected: countByStatus(own, APPLICATION_STATUS.REJECTED) };
    })
    .filter(({ total }) => total > 0)
    .map((club) => ({ ...club, percent: Math.round((club.rejected / club.total) * 100) }))
    .sort((first, second) => second.percent - first.percent || second.total - first.total)
    .map(({ name, total, rejected, percent }) => ({
      name,
      percent,
      valueText: `${rejected} / ${total} (${percent}%)`,
      ariaLabel: `${name}: ${total} jelentkezésből ${rejected} elutasítva, ${percent}%`,
    }));
}

// Jelentkezések a hét napjain (hétfőtől vasárnapig) sáv-elemekként
export function getWeekdayBars(applications) {
  const counts = new Array(WEEKDAY_NAMES.length).fill(0);
  applications.forEach(({ jelentkezesDatum }) => {
    const sundayFirst = new Date(jelentkezesDatum).getDay(); // 0 = vasárnap
    counts[(sundayFirst + 6) % 7] += 1;
  });

  const max = Math.max(1, ...counts);
  return WEEKDAY_NAMES.map((name, index) => ({
    name,
    percent: Math.round((counts[index] / max) * 100),
    valueText: `${counts[index]} db`,
    ariaLabel: `${name}: ${counts[index]} jelentkezés`,
  }));
}
