// stats-export.js – a statisztika CSV-be mentése (a böngészőben, a szerver nélkül).
// A pontosvessző a magyar Excel alapértelmezett elválasztója, a BOM miatt az ékezetek is jól jelennek meg.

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

// Egy mező: idézőjelek duplázva; a képlet-karakterrel kezdődő szöveg elé aposztróf kerül
// (különben az Excel képletként futtatná a szakkör nevét: CSV-injektálás)
function toCell(value) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildCsv(rows) {
  const header = COLUMNS.map(([title]) => toCell(title)).join(';');
  const lines = rows.map((row) => COLUMNS.map(([, key]) => toCell(row[key])).join(';'));
  return `﻿${[header, ...lines].join('\r\n')}`;
}

export function downloadCsv(fileName, csv) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
