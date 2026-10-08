// school-validate.js – az iskola-alapítási űrlap ellenőrzése. Nem nyúl a DOM-hoz, csak a hibákat adja vissza.
// A szabályok a school-fields.js-ben vannak; a szerver ugyanezeket (és még többet) ellenőrzi, a szerver a végső döntő.

import { CONSENT_FIELDS, TEXT_FIELDS } from './school-fields.js';

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const ALLOWED_DOCUMENT_EXTENSIONS = /\.(pdf|png|jpe?g)$/i;

const DEFAULT_REQUIRED_MESSAGE = 'Ez a mező kötelező';

function validateField(field, rawValue) {
  const value = rawValue.trim();

  if (value === '') {
    return field.required ? (field.requiredMessage ?? DEFAULT_REQUIRED_MESSAGE) : '';
  }
  if (field.maxLength !== undefined && value.length > field.maxLength) {
    return `Legfeljebb ${field.maxLength} karakter lehet`;
  }
  if (field.pattern !== undefined && !field.pattern.test(value)) {
    return field.patternMessage;
  }
  return '';
}

// A dokumentum (File vagy null): kötelező, PDF / PNG / JPG, legfeljebb 5 MB. Üres szöveg, ha rendben van.
export function validateDocument(file) {
  if (file === null) {
    return 'Tölts fel igazoló dokumentumot';
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return 'A fájl legfeljebb 5 MB lehet';
  }
  const typeIsAllowed = ALLOWED_DOCUMENT_TYPES.includes(file.type) || ALLOWED_DOCUMENT_EXTENSIONS.test(file.name);
  return typeIsAllowed ? '' : 'Csak PDF, PNG vagy JPG fájl tölthető fel';
}

// values: a mezők értékei név szerint (szöveg; a jelölőnégyzeteknél true / false); document: a kiválasztott fájl vagy null.
// Visszaad: { mezőNév: "hibaüzenet" } – üres objektum, ha minden rendben. A dokumentum hibája a "document" kulcson van.
export function validateSchool(values, document) {
  const errors = {};

  TEXT_FIELDS.forEach((field) => {
    const message = validateField(field, values[field.name]);
    if (message !== '') {
      errors[field.name] = message;
    }
  });

  const documentMessage = validateDocument(document);
  if (documentMessage !== '') {
    errors.document = documentMessage;
  }

  CONSENT_FIELDS.forEach(({ name, message }) => {
    if (values[name] !== true) {
      errors[name] = message;
    }
  });
  return errors;
}
