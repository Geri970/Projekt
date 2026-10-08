// stats-data-teachers.js – a "Tanárok" statisztikai oldal számításai.
// A rendszer összes szakkörét tanár szerint csoportosítjuk (a szakkör válaszában a tanár neve szerepel).

import { formatRating } from '../../Shared/js/format.js';
import { getAverageFill, getAverageRating } from './stats-data.js';

const UNKNOWN_TEACHER = 'Ismeretlen tanár';
const MAX_STARS = 5;

// Tanáronként a szakkörei: [{ name, clubs }], a legtöbb szakkörrel rendelkező elöl
function groupByTeacher(clubs) {
  const groups = new Map();
  clubs.forEach((club) => {
    const name = club.tanarNev ?? UNKNOWN_TEACHER;
    groups.set(name, [...(groups.get(name) ?? []), club]);
  });
  return [...groups]
    .map(([name, group]) => ({ name, clubs: group }))
    .sort((first, second) => second.clubs.length - first.clubs.length || first.name.localeCompare(second.name, 'hu'));
}

// Csempék: szakkört vezető tanárok, átlagos szakkörszám, a legtöbb szakkör egy tanárnál, átlagos telítettség
export function getTeacherTotals(clubs) {
  const groups = groupByTeacher(clubs);
  const fill = getAverageFill(clubs);
  return {
    teachers: groups.length,
    average: groups.length === 0 ? null : clubs.length / groups.length,
    most: groups.length === 0 ? null : groups[0].clubs.length,
    fill: fill === null ? null : `${fill}%`,
  };
}

// Hány szakkört vezet az egyes tanárok (sáv-elemekként)
export function getClubCountBars(clubs) {
  const groups = groupByTeacher(clubs);
  const max = Math.max(1, ...groups.map(({ clubs: group }) => group.length));
  return groups.map(({ name, clubs: group }) => ({
    name,
    percent: Math.round((group.length / max) * 100),
    valueText: `${group.length} szakkör`,
  }));
}

// Átlagos értékelés tanáronként (csak az értékelt szakkörökből), a legjobb elöl; a sáv hossza az 5 csillagból számolt arány
export function getRatingBars(clubs) {
  return groupByTeacher(clubs)
    .map(({ name, clubs: group }) => ({ name, rating: getAverageRating(group) }))
    .filter(({ rating }) => rating !== null)
    .sort((first, second) => second.rating - first.rating)
    .map(({ name, rating }) => ({
      name,
      percent: Math.round((rating / MAX_STARS) * 100),
      valueText: formatRating(rating),
      ariaLabel: `${name}: ${formatRating(rating)} átlagos értékelés az 5-ből`,
    }));
}

// Tanáronként egy táblázatsor: tanár, szakkör, férőhely, foglalt, telítettség, értékelés
export function getTeacherRows(clubs) {
  return groupByTeacher(clubs).map(({ name, clubs: group }) => {
    const rating = getAverageRating(group);
    const fill = getAverageFill(group);
    return [
      { text: name, header: true },
      group.length,
      group.reduce((total, club) => total + club.maxLetszam, 0),
      group.reduce((total, club) => total + club.jelentkezokSzama, 0),
      `${fill}%`,
      rating === null ? '–' : formatRating(rating),
    ];
  });
}
