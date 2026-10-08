// stats-data-categories.js – a "Kategóriák" statisztikai oldal számításai: szakkörök és sportok összehasonlítása.

import { formatRating } from '../../Shared/js/format.js';
import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { countByMonth, getAverageFill, getAverageRating, isSport } from './stats-data.js';
import { toPercentSlices } from './percent.js';

const CATEGORIES = [
  { name: 'Szakkörök', matches: (club) => !isSport(club) },
  { name: 'Sportok', matches: isSport },
];

// Egy kategória szakkörei: [{ name, clubs }]
function groupByCategory(clubs) {
  return CATEGORIES.map(({ name, matches }) => ({ name, clubs: clubs.filter(matches) }));
}

// Csempék: szakkörök és sportok száma, átlagos telítettségük (null, ha nincs ilyen)
export function getCategoryTotals(clubs) {
  const [clubGroup, sportGroup] = groupByCategory(clubs);
  const fill = (group) => getAverageFill(group.clubs);
  return {
    clubCount: clubGroup.clubs.length,
    sportCount: sportGroup.clubs.length,
    clubFill: fill(clubGroup),
    sportFill: fill(sportGroup),
  };
}

// Összehasonlító táblázat: kategóriánként egy sor
export function getCategoryRows(clubs, applications) {
  return groupByCategory(clubs).map(({ name, clubs: group }) => {
    const ids = new Set(group.map(({ id }) => id));
    const own = applications.filter(({ clubId }) => ids.has(clubId));
    const fill = getAverageFill(group);
    const rating = getAverageRating(group);
    return [
      { text: name, header: true },
      group.length,
      group.reduce((total, club) => total + club.maxLetszam, 0),
      group.reduce((total, club) => total + club.jelentkezokSzama, 0),
      fill === null ? '–' : `${fill}%`,
      own.filter(({ statusz }) => statusz === APPLICATION_STATUS.APPROVED).length,
      rating === null ? '–' : formatRating(rating),
    ];
  });
}

// Átlagos telítettség kategóriánként sáv-elemekként
export function getCategoryFillBars(clubs) {
  return groupByCategory(clubs)
    .filter(({ clubs: group }) => group.length > 0)
    .map(({ name, clubs: group }) => {
      const percent = getAverageFill(group);
      return { name, percent, valueText: `${percent}%`, ariaLabel: `${name}: ${percent}% átlagos telítettség` };
    });
}

// A szakkörök számának megoszlása a kördiagramhoz: { total, slices }
export function getClubCountShare(clubs) {
  return {
    total: clubs.length,
    slices: toPercentSlices(groupByCategory(clubs).map(({ name, clubs: group }) => ({ name, count: group.length }))),
  };
}

// Jelentkezések havonta kategóriánként: [{ label, clubs, sports }]
export function getMonthlyByCategory(clubs, applications, now = new Date()) {
  const sportIds = new Set(clubs.filter(isSport).map(({ id }) => id));
  return countByMonth(applications, ({ jelentkezesDatum }) => jelentkezesDatum, {
    clubs: ({ clubId }) => !sportIds.has(clubId),
    sports: ({ clubId }) => sportIds.has(clubId),
  }, now);
}
