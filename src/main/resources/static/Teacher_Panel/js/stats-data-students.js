// stats-data-students.js – a "Diákok" statisztikai oldal számításai (tiszta függvények, nem nyúlnak a DOM-hoz).
// A jelentkezések csak a tanár saját szakköreire vonatkoznak, ezért "nem jelentkezett" = nincs jelentkezése nála.

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { countByMonth } from './stats-data.js';

const TOP_STUDENT_COUNT = 5;
const MAX_APPLICATION_BUCKET = 3; // 0, 1, 2 és "3 vagy több"

export function getStudents(users) {
  return users.filter(({ role }) => role === 'DIAK');
}

// Diákonként az aktív (nem elutasított) és a jóváhagyott jelentkezések száma: [{ student, active, approved }]
function getStudentActivity(users, applications) {
  return getStudents(users).map((student) => {
    const own = applications.filter(({ userId }) => userId === student.id);
    return {
      student,
      active: own.filter(({ statusz }) => statusz !== APPLICATION_STATUS.REJECTED).length,
      approved: own.filter(({ statusz }) => statusz === APPLICATION_STATUS.APPROVED).length,
    };
  });
}

// Csempék: a diákok száma, hányan jelentkeztek, hányan nem, és hány a tiltott
export function getStudentTotals(users, applications) {
  const activity = getStudentActivity(users, applications);
  const applied = activity.filter(({ active }) => active > 0).length;
  return {
    students: activity.length,
    applied,
    notApplied: activity.length - applied,
    banned: getStudents(users).filter(({ banned }) => banned).length,
  };
}

// Hány diáknak hány aktív jelentkezése van: 0, 1, 2, 3+ (sáv-elemekként)
export function getApplicationCountBars(users, applications) {
  const counts = new Array(MAX_APPLICATION_BUCKET + 1).fill(0);
  getStudentActivity(users, applications).forEach(({ active }) => {
    counts[Math.min(active, MAX_APPLICATION_BUCKET)] += 1;
  });

  const max = Math.max(1, ...counts);
  return counts.map((count, applicationCount) => {
    const name = applicationCount === MAX_APPLICATION_BUCKET
      ? `${MAX_APPLICATION_BUCKET}+ jelentkezés`
      : `${applicationCount} jelentkezés`;
    return { name, percent: Math.round((count / max) * 100), valueText: `${count} diák` };
  });
}

// A legtöbb aktív jelentkezéssel rendelkező diákok táblázatsorai
export function getTopStudentRows(users, applications) {
  return getStudentActivity(users, applications)
    .filter(({ active }) => active > 0)
    .sort((first, second) => second.active - first.active
      || second.approved - first.approved
      || first.student.name.localeCompare(second.student.name, 'hu'))
    .slice(0, TOP_STUDENT_COUNT)
    .map(({ student, active, approved }, index) => [index + 1, { text: student.name, header: true }, active, approved]);
}

// Új diák-regisztrációk havonta
export function getMonthlyRegistrations(users, now = new Date()) {
  return countByMonth(getStudents(users), ({ createdAt }) => createdAt, { registered: () => true }, now);
}
