// dashboard-data.js – az admin Dashboard számításai (tiszta függvények, nem nyúlnak a DOM-hoz).
// A tevékenység-lista a naplóból készül (v27), a diagram a felhasználók regisztrációs idejéből.

import { getActionView } from './log-labels.js';
import { describeActivity } from './log-list.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['V', 'H', 'K', 'Sze', 'Cs', 'P', 'Szo'];

// A legfeljebb `limit` legújabb függő kérelem
export function getPendingRequests(requests, limit) {
  return requests.filter(({ statusz }) => statusz === 'PENDING').slice(0, limit);
}

// Az elmúlt `days` nap regisztrációi napokra bontva, a legrégebbi elöl.
// Pl. [{ label: 'H', count: 3, share: 100, date }]; a share a legmagasabb oszlophoz viszonyított arány (0–100).
export function countRegistrationsByDay(users, now = new Date(), days = 7) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const buckets = Array.from({ length: days }, (_, index) => {
    const date = new Date(today.getTime() - (days - 1 - index) * DAY_MS);
    return { date, label: WEEKDAYS[date.getDay()], count: 0 };
  });

  users.forEach(({ createdAt }) => {
    const created = new Date(createdAt);
    const day = new Date(created.getFullYear(), created.getMonth(), created.getDate());
    const bucket = buckets.find(({ date }) => date.getTime() === day.getTime());
    if (bucket !== undefined) {
      bucket.count += 1;
    }
  });

  const highest = Math.max(1, ...buckets.map(({ count }) => count));
  return buckets.map((bucket) => ({ ...bucket, share: Math.round((bucket.count / highest) * 100) }));
}

// A napló legutóbbi bejegyzései a tevékenység-listához (a napló újabbal kezdődik).
// Pl. [{ kind: 'Iskola elfogadva', modifier: 'success', text: 'Arany János Gimnázium (Kiss Tamás)', time }]
export function toActivityEvents(logEntries, limit) {
  return logEntries.slice(0, limit).map((entry) => ({
    kind: getActionView(entry.action).label,
    modifier: getActionView(entry.action).modifier,
    text: describeActivity(entry),
    time: entry.createdAt,
  }));
}

// A tanár nélküli iskolák figyelmeztető szövege; üres szöveg, ha nincs ilyen iskola
export function describeTeacherlessSchools(schools) {
  if (schools.length === 0) {
    return '';
  }
  const names = schools.slice(0, 3).map(({ name }) => name).join(', ');
  const rest = schools.length > 3 ? ` és még ${schools.length - 3}` : '';
  return schools.length === 1
    ? `A(z) ${names} iskolának nincs tanára.`
    : `${schools.length} iskolának nincs tanára: ${names}${rest}.`;
}
