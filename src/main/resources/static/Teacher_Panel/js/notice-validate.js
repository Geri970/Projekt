// notice-validate.js – a hirdetmény-űrlap ellenőrzése. Nem nyúl a DOM-hoz, csak a hibákat adja vissza.
// A szabályok megegyeznek a szerveréval (NoticeService), így a szerver ritkán fog hibát jelezni.

export const LIMITS = { title: 100, content: 1000 };

// values: { title, content }. Visszaad: { mezőNév: "hibaüzenet" } – üres objektum, ha minden rendben
export function validateNotice(values) {
  const errors = {};

  checkText(errors, 'title', values.title, LIMITS.title, 'A cím');
  checkText(errors, 'content', values.content, LIMITS.content, 'A szöveg');
  return errors;
}

function checkText(errors, field, value, maxLength, label) {
  if (value.trim() === '') {
    errors[field] = `${label} megadása kötelező!`;
  } else if (value.trim().length > maxLength) {
    errors[field] = `${label} legfeljebb ${maxLength} karakter lehet!`;
  }
}
