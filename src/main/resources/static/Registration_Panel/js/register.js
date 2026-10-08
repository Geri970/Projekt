// register.js – a regisztrációs oldal működése.
// Feladata: az űrlap beolvasása, ellenőrzése, elküldése és a hibák megjelenítése.
// A részfeladatokat a core/ mappa modulai végzik.

import { registerUser, ApiError } from './api.js';
import { saveLoggedInUser, getHomeUrlForRole } from '../../Shared/js/session.js';
import { validateRegistration } from './validate.js';
import {
  setFieldError,
  clearFieldError,
  showFormError,
  hideFormError,
  setSubmitting,
  initPasswordToggle,
} from '../../Shared/js/form-ui.js';

const FIELD_NAMES = ['username', 'email', 'password'];

const form = document.querySelector('#register-form');
const formError = document.querySelector('#register-error');
const submitButton = document.querySelector('#register-submit');

initPasswordToggle(document.querySelector('#password-toggle'), form.elements.password);

form.addEventListener('submit', handleSubmit);
form.addEventListener('input', handleInput);

// --- Eseménykezelők ---

async function handleSubmit(event) {
  event.preventDefault(); // ne töltődjön újra az oldal
  hideFormError(formError);

  const values = readFormValues();
  const errors = validateRegistration(values);
  showFieldErrors(errors);

  if (Object.keys(errors).length > 0) {
    focusFirstInvalidField(errors);
    return;
  }

  setSubmitting(submitButton, true);
  try {
    // A szerver mindenkit diákként regisztrál; a regisztráció után rögtön be is léptetjük
    const user = await registerUser(values);
    saveLoggedInUser(user);
    window.location.assign(getHomeUrlForRole(user.role));
  } catch (error) {
    handleRegisterError(error);
    setSubmitting(submitButton, false);
  }
}

// Ha a felhasználó gépelni kezd egy hibás mezőben, a hiba eltűnik
function handleInput(event) {
  clearFieldError(event.target);
  hideFormError(formError);
}

// --- Segédfüggvények ---

// A felhasználónevet és az e-mailt megtisztítjuk a felesleges szóközöktől, a jelszót nem (abban a szóköz is lehet jelszó része)
function readFormValues() {
  return {
    username: form.elements.username.value.trim(),
    email: form.elements.email.value.trim(),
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

function handleRegisterError(error) {
  // A szerver egy konkrét mezőhöz kötött hibát adott (pl. foglalt felhasználónév)
  if (error instanceof ApiError && FIELD_NAMES.includes(error.field)) {
    setFieldError(form.elements[error.field], error.message);
    form.elements[error.field].focus();
    return;
  }

  // Más szerverhiba: a szerver üzenetét mutatjuk. Hálózati hiba: általános szöveg, a részletek a konzolra kerülnek.
  if (error instanceof ApiError) {
    showFormError(formError, error.message);
  } else {
    console.error(error);
    showFormError(formError, 'Nem sikerült kapcsolódni a szerverhez. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
  }
}
