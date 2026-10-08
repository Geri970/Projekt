// account-validate.js – a fiókadatok (felhasználónév, e-mail, jelszó) ellenőrzése: a regisztráció és a Profil oldal közös része.
// Fontos: ez csak gyors visszajelzés a felhasználónak. A valódi, megbízható
// ellenőrzést a szerver (Spring Boot) végzi, mert a böngészős kód megkerülhető.

// A felhasználónév és az e-mail maximális hosszát a HTML maxlength attribútuma korlátozza
// (az adatbázisban: user.name VARCHAR(50), user.email VARCHAR(255)).
const USERNAME_MIN_LENGTH = 3;
const PASSWORD_MIN_LENGTH = 8;
// A BCrypt (jelszó-hashelés) csak az első 72 bájtot dolgozza fel, ezért ennél hosszabb jelszót nem engedünk
const PASSWORD_MAX_LENGTH = 72;

// Betű (ékezetes is), szám, pont, kötőjel, alsóvonás
const USERNAME_PATTERN = /^[\p{L}\p{N}._-]+$/u;
// Egyszerű ellenőrzés: valami@valami.valami (szóköz nélkül)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Minden validátor ugyanúgy működik: hibás érték esetén a hibaüzenetet adja vissza, jó érték esetén üres szöveget.

export function validateUsername(username) {
  if (username === '') {
    return 'Add meg a felhasználóneved';
  }
  if (username.length < USERNAME_MIN_LENGTH) {
    return `A felhasználónév legalább ${USERNAME_MIN_LENGTH} karakter hosszú legyen`;
  }
  if (!USERNAME_PATTERN.test(username)) {
    return 'Csak betű, szám, pont, kötőjel és alsóvonás használható';
  }
  return '';
}

export function validateEmail(email) {
  if (email === '') {
    return 'Add meg az e-mail címed';
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'Érvényes e-mail címet adj meg';
  }
  return '';
}

export function validatePassword(password) {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `A jelszó legalább ${PASSWORD_MIN_LENGTH} karakter hosszú legyen`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `A jelszó legfeljebb ${PASSWORD_MAX_LENGTH} karakter hosszú lehet`;
  }
  return '';
}
