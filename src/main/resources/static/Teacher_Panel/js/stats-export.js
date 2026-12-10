// stats-export.js – a statisztika CSV-be mentése: az oszlopok itt vannak, az előállítás a Shared/js/csv.js-ben.

import { buildCsv as buildCsvFile, downloadCsv } from '../../Shared/js/csv.js';

const COLUMNS = [
  ['Szakkör', 'name'],
  ['Kategória', 'category'],
  ['Max. létszám', 'capacity'],
  ['Aktív jelentkezők', 'active'],
  ['Jóváhagyott', 'approved'],
  ['Függőben', 'pending'],
  ['Elutasított', 'rejected'],
  ['Telítettség (%)', 'fillPercent'],
  ['Átlagos értékelés', 'rating'],
  ['Értékelések száma', 'ratingCount'],
];

export function buildCsv(rows) {
  return buildCsvFile(COLUMNS, rows);
}

export { downloadCsv };
