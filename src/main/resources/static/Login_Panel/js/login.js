// login.js – a bejelentkezési oldal működése.
// Feladata: az űrlap beolvasása, ellenőrzése, elküldése és a hibák megjelenítése.

import { loginUser, verifyTwoFactor, ApiError } from './api.js';
import { validateLogin, validateTwoFactorCode } from './validate.js';
import { saveLoggedInUser, getHomeUrlForRole } from '../../Shared/js/session.js';
import { buildInviteLink, takePendingInvite } from '../../Shared/js/invite-link.js';
import {
  setFieldError,
  markFieldInvalid,
  clearFieldError,
  showFormError,
  hideFormError,
  setSubmitting,
  initPasswordToggle,
} from '../../Shared/js/form-ui.js';

const FIELD_NAMES = ['username', 'password'];

const form = document.querySelector('#login-form');
const formError = document.querySelector('#login-error');
const submitButton = document.querySelector('#login-submit');

const passwordStep = document.querySelector('#password-step');
const codeForm = document.querySelector('#code-form');
const codeInput = codeForm.elements.code;
const codeError = document.querySelector('#code-error');
const codeButton = document.querySelector('#code-submit');

// A jelszó után kapott jegy (kétlépcsős belépésnél); csak a memóriában él
let pendingChallenge = null;

initPasswordToggle(document.querySelector('#password-toggle'), form.elements.password);

form.addEventListener('submit', handleSubmit);
form.addEventListener('input', handleInput);
codeForm.addEventListener('submit', handleCodeSubmit);
codeForm.addEventListener('input', () => {
  clearFieldError(codeInput);
  hideFormError(codeError);
});
document.querySelector('#code-back').addEventListener('click', showPasswordStep);

// --- Eseménykezelők ---

async function handleSubmit(event) {
  event.preventDefault(); // ne töltődjön újra az oldal
  hideFormError(formError);

  const values = readFormValues();
  const errors = validateLogin(values);
  showFieldErrors(errors);

  if (Object.keys(errors).length > 0) {
    focusFirstInvalidField(errors);
    return;
  }

  setSubmitting(submitButton, true);
  try {
    const response = await loginUser(values);
    if (response.twoFactorRequired) {
      pendingChallenge = response.challenge;
      showCodeStep();
      setSubmitting(submitButton, false);
      return;
    }
    finishLogin(response);
  } catch (error) {
    handleLoginError(error);
    setSubmitting(submitButton, false);
  }
}

// A kétlépcsős belépés második lépése: a hitelesítő alkalmazás kódja
async function handleCodeSubmit(event) {
  event.preventDefault();
  hideFormError(codeError);

  const code = codeInput.value.replace(/\s/g, ''); // a "123 456" alakú beírás is jó
  const message = validateTwoFactorCode(code);
  if (message !== null) {
    setFieldError(codeInput, message);
    codeInput.focus();
    return;
  }

  setSubmitting(codeButton, true);
  try {
    finishLogin(await verifyTwoFactor({ challenge: pendingChallenge, code }));
  } catch (error) {
    handleCodeError(error);
    setSubmitting(codeButton, false);
  }
}

// Ha a felhasználó gépelni kezd, a hibák eltűnnek (mindkét mezőé, mert a "hibás adatok" hiba a két mezőhöz együtt tartozik)
function handleInput() {
  FIELD_NAMES.forEach((fieldName) => clearFieldError(form.elements[fieldName]));
  hideFormError(formError);
}

// --- Segédfüggvények ---

// Sikeres belépés: a felhasználó mentése, majd szerepkör szerint a megfelelő felületre
function finishLogin(user) {
  saveLoggedInUser(user);
  window.location.assign(getLandingUrl(user));
}

function showCodeStep() {
  passwordStep.hidden = true;
  codeForm.hidden = false;
  codeInput.value = '';
  codeInput.focus();
}

// Vissza a jelszóhoz: a jegy eldobódik, a jelszó mező üres marad
function showPasswordStep() {
  pendingChallenge = null;
  codeForm.hidden = true;
  passwordStep.hidden = false;
  form.elements.password.value = '';
  clearFieldError(codeInput);
  hideFormError(codeError);
  form.elements.password.focus();
}

// Ha a belépő diák meghívó linkről érkezett, oda tér vissza; különben a saját főoldalára
function getLandingUrl(user) {
  const pendingCode = takePendingInvite();
  return pendingCode !== null && user.role === 'DIAK' ? buildInviteLink(pendingCode) : getHomeUrlForRole(user.role);
}

// A felhasználónevet megtisztítjuk a felesleges szóközöktől, a jelszót nem
function readFormValues() {
  return {
    username: form.elements.username.value.trim(),
    password: form.elements.password.value,
  };
}

function showFieldErrors(errors) {
  for (const fieldName of FIELD_NAMES) {
    const input = form.elements[fieldName];
    if (errors[fieldName]) {
      setFieldError(input, errors[fieldName]);
    } else {
      clearFieldError(input);
    }
  }
}

function focusFirstInvalidField(errors) {
  const firstInvalidName = FIELD_NAMES.find((fieldName) => errors[fieldName]);
  form.elements[firstInvalidName].focus();
}

function handleLoginError(error) {
  // Hibás felhasználónév vagy jelszó: mindkét mező piros, az üzenet a jelszó alatt jelenik meg
  if (error instanceof ApiError && error.field === 'credentials') {
    markFieldInvalid(form.elements.username);
    setFieldError(form.elements.password, error.message);
    form.elements.password.focus();
    return;
  }

  // Más szerverüzenet (pl. letiltott fiók): az űrlap fölött jelenik meg.
  // Hálózati hiba: általános szöveg, a részletek a konzolra kerülnek.
  if (error instanceof ApiError) {
    showFormError(formError, error.message);
  } else {
    console.error(error);
    showFormError(formError, 'Nem sikerült kapcsolódni a szerverhez. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
  }
}

// Hibás kód: a mező alatt jelenik meg; lejárt jegy vagy letiltás: a kódlépés tetején, és vissza lehet lépni a jelszóhoz
function handleCodeError(error) {
  if (error instanceof ApiError && error.field === 'code') {
    setFieldError(codeInput, error.message);
    codeInput.select();
    return;
  }
  if (error instanceof ApiError) {
    showFormError(codeError, error.message);
    return;
  }
  console.error(error);
  showFormError(codeError, 'Nem sikerült kapcsolódni a szerverhez. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
}
