// csv.js – táblázat mentése CSV-be (a böngészőben, a szerver nélkül). A statisztika és az admin napló közösen használja.
// A pontosvessző a magyar Excel alapértelmezett elválasztója, a BOM miatt az ékezetek is jól jelennek meg.

// Egy mező: idézőjelek duplázva; a képlet-karakterrel kezdődő szöveg elé aposztróf kerül
// (különben az Excel képletként futtatná pl. egy szakkör nevét: CSV-injektálás)
function toCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

// columns: [[fejléc, kulcs]], rows: az objektumok listája
export function buildCsv(columns, rows) {
  const header = columns.map(([title]) => toCell(title)).join(';');
  const lines = rows.map((row) => columns.map(([, key]) => toCell(row[key])).join(';'));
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
