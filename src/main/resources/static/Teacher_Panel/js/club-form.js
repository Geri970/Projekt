// club-form.js – a szakkör létrehozása / szerkesztése űrlap vezérlője.
// Cím nélkül (club-form.html) új szakkört hoz létre, ?id=3 esetén a 3-as szakkört szerkeszti.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { pageUrl } from '../../Shared/js/paths.js';
import { describeError } from '../../Shared/js/feedback.js';
import {
  clearFieldError, hideFormError, setFieldError, setSubmitting, showFormError,
} from '../../Shared/js/form-ui.js';
import { ApiError, createClub, getClub, updateClub } from './api.js';
import { DAYS, formatSchedule, parseSchedule } from './club-schedule.js';
import { validateClub } from './club-validate.js';
import { setFlashMessage } from './flash-message.js';

const user = requireLoggedInUser(['TANAR']);

// Az űrlapmezők: az ellenőrzés kulcsa -> a beviteli elem
const form = document.querySelector('#club-form');
const inputs = {
  name: form.elements.namedItem('name'),
  description: form.elements.namedItem('leiras'),
  day: form.elements.namedItem('day'),
  start: form.elements.namedItem('start'),
  end: form.elements.namedItem('end'),
  place: form.elements.namedItem('place'),
  capacity: form.elements.namedItem('capacity'),
};

// A szerver mezőneve -> az ellenőrzés kulcsa (a szerver "idopont" hibája a nap mezőnél jelenik meg)
const FORM_FIELD_BY_SERVER_FIELD = {
  name: 'name',
  leiras: 'description',
  idopont: 'day',
  helyszin: 'place',
  maxLetszam: 'capacity',
};

const formError = document.querySelector('#form-error');
const pageError = document.querySelector('#page-error');
const submitButton = document.querySelector('#submit-button');
const page = document.querySelector('#form-page');

const editedClubId = Number(new URLSearchParams(window.location.search).get('id')) || null;

// Szerkesztésnél a betöltött szakkör (a létszám alsó korlátjához kell)
let editedClub = null;

async function start() {
  initAppShell({ activeKey: 'clubs', user, searchPlaceholder: 'Keresés...' });
  wirePageLinks();
  fillDayOptions();
  bindEvents();

  if (editedClubId === null) {
    showMode();
    page.setAttribute('aria-busy', 'false');
  } else {
    await loadClub();
  }
}

// --- Felépítés ---

function fillDayOptions() {
  inputs.day.append(...DAYS.map((day) => new Option(day, day)));
}

// Új szakkör vagy szerkesztés: a cím és a gomb felirata ehhez igazodik
function showMode() {
  const isEdit = editedClubId !== null;
  const title = isEdit ? 'Szakkör szerkesztése' : 'Új szakkör létrehozása';

  document.querySelector('#form-title').textContent = title;
  document.querySelector('#breadcrumb-current').textContent = isEdit ? 'Szerkesztés' : 'Új szakkör';
  document.title = `${title} – EduSphere`;
  submitButton.querySelector('.btn__label').textContent = isEdit ? 'Módosítások mentése' : 'Szakkör létrehozása';
}

// --- Betöltés (szerkesztésnél) ---

async function loadClub() {
  pageError.hidden = true;
  form.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    editedClub = await getClub(editedClubId);
    fillForm(editedClub);
    showMode();
    form.hidden = false;
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

function fillForm(club) {
  inputs.name.value = club.name;
  inputs.description.value = club.leiras;
  inputs.place.value = club.helyszin;
  inputs.capacity.value = club.maxLetszam;
  form.elements.kategoria.value = club.kategoria === 'SPORT' ? 'SPORT' : 'SZAKKOR';

  const schedule = parseSchedule(club.idopont);
  if (schedule === null) {
    // Régi, szabad szöveges időpont: az új mezők üresek, a régit megmutatjuk, hogy át lehessen venni
    const note = document.querySelector('#legacy-schedule-note');
    note.textContent = `A korábbi időpont: ${club.idopont}. Add meg újra a mezőkben.`;
    note.hidden = false;
    return;
  }
  inputs.day.value = schedule.day;
  inputs.start.value = schedule.start;
  inputs.end.value = schedule.end;
}

// --- Mentés ---

function readValues() {
  return Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value]));
}

// A szerver által várt formátum
function buildClubData(values) {
  return {
    name: values.name.trim(),
    leiras: values.description.trim(),
    idopont: formatSchedule(values),
    helyszin: values.place.trim(),
    maxLetszam: Number(values.capacity),
    kategoria: form.elements.kategoria.value,
  };
}

async function handleSubmit(event) {
  event.preventDefault();
  hideFormError(formError);
  clearAllFieldErrors();

  const values = readValues();
  const minCapacity = editedClub === null ? undefined : editedClub.jelentkezokSzama;
  const errors = validateClub(values, { minCapacity });

  if (Object.keys(errors).length > 0) {
    showFieldErrors(errors);
    return;
  }

  setSubmitting(submitButton, true);
  try {
    const clubData = buildClubData(values);
    const saved = editedClubId === null
      ? await createClub({ teacherId: user.id, clubData })
      : await updateClub({ clubId: editedClubId, teacherId: user.id, clubData });

    setFlashMessage(`${editedClubId === null ? 'Szakkör létrehozva' : 'Szakkör módosítva'}: ${saved.name}`);
    window.location.assign(pageUrl('teacherClubs'));
  } catch (error) {
    showServerError(error);
    setSubmitting(submitButton, false);
  }
}

// --- Hibák megjelenítése ---

// Az első hibás mezőre ugrik a fókusz, hogy a billentyűzetes és a képernyőolvasós felhasználó is megtalálja
function showFieldErrors(errors) {
  Object.entries(errors).forEach(([key, message]) => setFieldError(inputs[key], message));
  inputs[Object.keys(errors)[0]].focus();
}

function showServerError(error) {
  const formField = error instanceof ApiError ? FORM_FIELD_BY_SERVER_FIELD[error.field] : undefined;

  if (formField === undefined) {
    showFormError(formError, describeError(error));
    return;
  }
  setFieldError(inputs[formField], error.message);
  inputs[formField].focus();
}

function clearAllFieldErrors() {
  Object.values(inputs).forEach(clearFieldError);
}

// --- Eseménykezelők ---

function bindEvents() {
  form.addEventListener('submit', handleSubmit);

  // Gépelés közben eltűnik az adott mező hibája
  Object.values(inputs).forEach((input) => {
    input.addEventListener('input', () => clearFieldError(input));
  });

  document.querySelector('#page-error-retry').addEventListener('click', loadClub);
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
