// notice-list.js – a tanári hirdetménylista tiszta logikája (szűrés, számlálás). Nem nyúl a DOM-hoz.

import { getTypeKey } from './notice-types.js';

export const ALL_TYPES = 'ALL';

// Pl. { ALL: 6, FONTOS: 1, INFORMACIO: 4, ESEMENY: 1 }
export function countByType(notices) {
  const counts = { [ALL_TYPES]: notices.length, FONTOS: 0, INFORMACIO: 0, ESEMENY: 0 };
  notices.forEach((notice) => {
    counts[getTypeKey(notice)] += 1;
  });
  return counts;
}

// type: ALL_TYPES vagy egy típus; query: a felső sávba írt szöveg (cím vagy szöveg). A legújabb van elöl.
export function filterNotices(notices, { type, query }) {
  const normalizedQuery = query.trim().toLowerCase();

  return notices
    .filter((notice) => type === ALL_TYPES || getTypeKey(notice) === type)
    .filter((notice) => normalizedQuery === ''
      || notice.title.toLowerCase().includes(normalizedQuery)
      || notice.content.toLowerCase().includes(normalizedQuery))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}
