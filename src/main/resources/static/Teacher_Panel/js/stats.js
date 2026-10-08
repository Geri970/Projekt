// stats.js – a Statisztikák hub vezérlője: az összesítő csempék és a kártyák kulcsszámai.
// A részletes statisztikák külön oldalakon vannak (stats-*.html), mindegyiknek saját vezérlője van.

import { formatRating } from '../../Shared/js/format.js';
import { startStatsPage } from './stats-page.js';
import {
  getAllClubs, getTeacherApplications, getTeacherClubs, getTeacherNotices, getUsers,
} from './api.js';
import { getAverageRating, isSport } from './stats-data.js';
import { getMostDemandedClubName } from './stats-data-popularity.js';
import { getScheduleTotals } from './stats-data-schedule.js';
import { getStudents } from './stats-data-students.js';
import { getTeacherTotals } from './stats-data-teachers.js';

// Ahol az adat nem töltődött be, a csempén "–" áll (nem 0, mert az hamis szám lenne)
function getTiles({ clubs, applications, users, notices, allClubs }) {
  const averageRating = clubs === null ? null : getAverageRating(clubs);
  const topClub = clubs !== null && applications !== null ? getMostDemandedClubName(clubs, applications) : null;

  return {
    studentCount: users === null ? null : getStudents(users).length,
    clubCount: clubs === null ? null : clubs.length,
    applicationCount: applications === null ? null : applications.length,
    averageRating: averageRating === null ? null : formatRating(averageRating),
    ratingCount: clubs === null ? null : clubs.reduce((total, club) => total + (club.ertekelesekSzama ?? 0), 0),
    topClub,
    sportCount: clubs === null ? null : clubs.filter(isSport).length,
    busiestDay: clubs === null ? null : getScheduleTotals(clubs).busiestDay,
    noticeCount: notices === null ? null : notices.length,
    teacherCount: allClubs === null ? null : getTeacherTotals(allClubs).teachers,
  };
}

startStatsPage({
  sources: {
    clubs: getTeacherClubs, applications: getTeacherApplications, users: getUsers, notices: getTeacherNotices, allClubs: getAllClubs,
  },
  panels: [],
  tiles: getTiles,
});
