// feedback.js – visszajelzés a felhasználónak (sikeres / sikertelen művelet) egy közös helyen.
// A képernyőolvasók a role="status" elemet felolvassák.

import { ApiError } from './http.js';

const CONNECTION_ERROR_MESSAGE = 'Nem sikerült kapcsolódni a szerverhez. Próbáld újra később.';

// A szerver saját hibaüzenetét mutatjuk, minden mást általános szöveggel
export function describeError(error) {
  return error instanceof ApiError ? error.message : CONNECTION_ERROR_MESSAGE;
}

export function showFeedback(element, message, kind) {
  element.textContent = message;
  element.className = `feedback feedback--${kind}`;
  element.hidden = false;
}
