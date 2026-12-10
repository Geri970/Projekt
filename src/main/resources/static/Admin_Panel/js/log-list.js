// log-list.js – a napló tiszta logikája (szűrés, CSV-sorok). Nem nyúl a DOM-hoz.

import { formatDateTime } from '../../Shared/js/format.js';
import { LOG_CATEGORIES, getActionView } from './log-labels.js';

// A CSV oszlopai: [fejléc, kulcs a csvRows eredményében]
export const LOG_CSV_COLUMNS = [
  ['Időpont', 'time'],
  ['Esemény', 'event'],
  ['Végezte', 'actor'],
  ['Tárgy', 'target'],
  ['Indok', 'detail'],
];

// category: LOG_CATEGORIES egyike; query: a felső sávba írt szöveg (esemény, végző, tárgy vagy indok)
export function filterLog(entries, { category, query }) {
  const normalizedQuery = query.trim().toLowerCase();

  return entries
    .filter((entry) => category === LOG_CATEGORIES.ALL || getActionView(entry.action).category === category)
    .filter((entry) => normalizedQuery === ''
      || [getActionView(entry.action).label, entry.actorName, entry.targetName, entry.detail]
        .some((text) => (text ?? '').toLowerCase().includes(normalizedQuery)));
}

// A megjelenített (szűrt) bejegyzések CSV-sorai, ugyanabban a sorrendben, mint a képernyőn
export function toCsvRows(entries) {
  return entries.map((entry) => ({
    time: formatDateTime(entry.createdAt),
    event: getActionView(entry.action).label,
    actor: entry.actorName,
    target: entry.targetName,
    detail: entry.detail,
  }));
}

// Egy rövid szöveg a Dashboard tevékenység-listájához. Pl. "Arany János Gimnázium (Kiss Tamás)"
export function describeActivity(entry) {
  return entry.targetName && entry.targetName !== entry.actorName
    ? `${entry.targetName} (${entry.actorName})`
    : entry.actorName;
}
