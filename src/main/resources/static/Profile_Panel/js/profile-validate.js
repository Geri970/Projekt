// profile-validate.js – a Profil oldal két űrlapjának ellenőrzése. Nem nyúl a DOM-hoz, csak a hibákat adja vissza.
// A mezőszabályok a közös account-validate.js-ben vannak (a regisztrációval megegyeznek).

import { validateEmail, validatePassword, validateUsername } from '../../Shared/js/account-validate.js';

export const BIO_MAX_LENGTH = 200;
const CLASS_NAME_MAX_LENGTH = 10;
const CLASS_NAME_PATTERN = /^[\p{L}\p{N}./ -]*$/u; // az üres osztály is érvényes

const REQUIRED_PASSWORD_MESSAGE = 'Add meg a jelenlegi jelszavad';

// Visszaad: { mezőNév: "hibaüzenet" } – üres objektum, ha minden rendben. A mezőnevek a szerver mezőnevei.
function collectErrors(messages) {
  return Object.fromEntries(Object.entries(messages).filter(([, message]) => message !== ''));
}

// values: { username, email, currentPassword }
export function validateProfile({ username, email, currentPassword }) {
  return collectErrors({
    username: validateUsername(username.trim()),
    email: validateEmail(email.trim()),
    currentPassword: currentPassword === '' ? REQUIRED_PASSWORD_MESSAGE : '',
  });
}

// values: { currentPassword, newPassword, confirmPassword }
export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  return collectErrors({
    currentPassword: currentPassword === '' ? REQUIRED_PASSWORD_MESSAGE : '',
    newPassword: validatePassword(newPassword),
    confirmPassword: newPassword !== confirmPassword ? 'A két jelszó nem egyezik' : '',
  });
}

// values: { bio, className } – mindkettő elhagyható, csak a hosszt és a megengedett jeleket nézzük
export function validateAbout({ bio, className }) {
  return collectErrors({
    bio: bio.trim().length > BIO_MAX_LENGTH ? `A bemutatkozás legfeljebb ${BIO_MAX_LENGTH} karakter lehet` : '',
    className: className.trim().length > CLASS_NAME_MAX_LENGTH || !CLASS_NAME_PATTERN.test(className.trim())
      ? `Az osztály legfeljebb ${CLASS_NAME_MAX_LENGTH} karakter lehet (betű, szám, pont, törtvonal, kötőjel), pl. 13.B`
      : '',
  });
}
