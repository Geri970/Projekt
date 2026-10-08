// stats-data-notices.js – a "Hirdetmények" statisztikai oldal számításai.

import { formatDate } from '../../Shared/js/format.js';
import { NOTICE_TYPE, getTypeKey, getTypeView } from './notice-types.js';
import { countByMonth } from './stats-data.js';
import { toPercentSlices } from './percent.js';

const LATEST_COUNT = 8;
const TYPES = [NOTICE_TYPE.IMPORTANT, NOTICE_TYPE.INFO, NOTICE_TYPE.EVENT];

function countOfType(notices, type) {
  return notices.filter((notice) => getTypeKey(notice) === type).length;
}

// Csempék: az összes hirdetmény és típusonkénti darabszám
export function getNoticeTotals(notices) {
  return {
    total: notices.length,
    important: countOfType(notices, NOTICE_TYPE.IMPORTANT),
    info: countOfType(notices, NOTICE_TYPE.INFO),
    event: countOfType(notices, NOTICE_TYPE.EVENT),
  };
}

// Típus szerinti megoszlás a kördiagramhoz: { total, slices }
export function getNoticeTypeShare(notices) {
  return {
    total: notices.length,
    slices: toPercentSlices(TYPES.map((type) => ({
      name: getTypeView({ tipus: type }).label,
      count: countOfType(notices, type),
    }))),
  };
}

// Hirdetmények havonta
export function getMonthlyNotices(notices, now = new Date()) {
  return countByMonth(notices, ({ createdAt }) => createdAt, { published: () => true }, now);
}

// A legutóbbi hirdetmények táblázatsorai (cím, típus-pirula, dátum)
export function getLatestNoticeRows(notices) {
  const pillByModifier = { important: 'danger', info: 'neutral', event: 'success' };
  return [...notices]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .slice(0, LATEST_COUNT)
    .map((notice) => {
      const view = getTypeView(notice);
      return [{ text: notice.title, header: true }, { text: view.label, pill: pillByModifier[view.modifier] }, formatDate(notice.createdAt)];
    });
}
