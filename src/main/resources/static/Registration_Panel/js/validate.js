// validate.js – a regisztrációs űrlap ellenőrzése. A mezőszabályok a Shared/js/account-validate.js-ben vannak
// (a Profil oldal is azokat használja). A valódi ellenőrzést a szerver végzi, ez csak gyors visszajelzés.

import { validateEmail, validatePassword, validateUsername } from '../../Shared/js/account-validate.js';

// Az egész regisztrációs űrlapot ellenőrzi.
// Csak a hibás mezőket adja vissza, pl. { email: 'Érvényes e-mail címet adj meg' }.
// Üres objektum = minden mező rendben van.
export function validateRegistration({ username, email, password }) {
  const messages = {
    username: validateUsername(username),
    email: validateEmail(email),
    password: validatePassword(password),
  };

  const errors = {};
  for (const [fieldName, message] of Object.entries(messages)) {
    if (message !== '') {
      errors[fieldName] = message;
    }
  }
  return errors;
}
