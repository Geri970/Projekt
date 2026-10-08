// ratings.js – az Értékeléseim oldal vezérlője: betöltés, űrlap ellenőrzése és küldése.
// A kirajzolást a rating-views.js, az ellenőrzést a rating-validate.js végzi.

import { STUDENT_PAGE_ROLES, requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import {
  clearFieldError,
  hideFormError,
  setFieldError,
  setSubmitting,
  showFormError,
} from '../../Shared/js/form-ui.js';
import { createRating, getClubs, getMyApplications, getMyRatings } from './api.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { getRateableClubs, sortRatingsNewestFirst } from './rating-list.js';
import { renderRateableClubs, renderRatings } from './rating-views.js';
import { validateRating } from './rating-validate.js';
import { initStarRating } from './star-rating.js';

const user = requireLoggedInUser(STUDENT_PAGE_ROLES);

const state = {
  clubs: [],
  applications: [],
  ratings: [],
};

const form = document.querySelector('#rating-form');
const clubSelect = document.querySelector('#rating-club');
const starGroup = document.querySelector('#star-rating');
const opinionInput = document.querySelector('#rating-opinion');
const submitButton = document.querySelector('#rating-submit');
const formError = document.querySelector('#rating-form-error');
const feedbackElement = document.querySelector('#ratings-feedback');
const ratingList = document.querySelector('#rating-list');
const pageError = document.querySelector('#page-error');

// Melyik mező melyik hibakulcshoz tartozik (a stílusos hibajelzéshez a mezőt kell megadni)
const FIELD_INPUTS = {
  club: clubSelect,
  star: starGroup.querySelector('input'),
  opinion: opinionInput,
};

async function start() {
  initAppShell({ activeKey: 'ratings', user, searchPlaceholder: 'Értékelés keresése...' });
  wirePageLinks();
  initStarRating(starGroup);
  bindEvents();
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  ratingList.setAttribute('aria-busy', 'true');

  try {
    await refreshData();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    ratingList.setAttribute('aria-busy', 'false');
  }
}

async function refreshData() {
  [state.clubs, state.applications, state.ratings] = await Promise.all([
    getClubs(),
    getMyApplications(user.id),
    getMyRatings(user.id),
  ]);
  render();
}

function render() {
  renderRatings(ratingList, sortRatingsNewestFirst(state.ratings));
  renderRateableClubs(clubSelect, getRateableClubs(state.applications, state.clubs, state.ratings));
}

// --- Űrlap ---

// Visszaadja a kiválasztott csillagok számát, vagy null-t, ha még nincs kiválasztva
function getSelectedStar() {
  const checked = starGroup.querySelector('input:checked');
  return checked === null ? null : Number(checked.value);
}

function readForm() {
  return {
    clubId: clubSelect.value,
    star: getSelectedStar(),
    opinion: opinionInput.value.trim(),
  };
}

function showFieldErrors(errors) {
  Object.entries(errors).forEach(([field, message]) => setFieldError(FIELD_INPUTS[field], message));
}

function clearAllErrors() {
  Object.values(FIELD_INPUTS).forEach(clearFieldError);
  hideFormError(formError);
}

function resetForm() {
  form.reset();
  starGroup.dispatchEvent(new Event('change')); // a csillagok újrafestése
}

async function handleSubmit(event) {
  event.preventDefault();
  clearAllErrors();

  const values = readForm();
  const errors = validateRating(values);
  if (Object.keys(errors).length > 0) {
    showFieldErrors(errors);
    return;
  }

  setSubmitting(submitButton, true);
  try {
    await createRating({ userId: user.id, clubId: Number(values.clubId), star: values.star, opinion: values.opinion });
    resetForm();
    await refreshData();
    showFeedback(feedbackElement, 'Köszönjük az értékelést!', 'success');
  } catch (error) {
    showSubmitError(error);
  } finally {
    setSubmitting(submitButton, false);
  }
}

// A szerver által megnevezett mező alatt jelenik meg a hiba, a többi az űrlap tetején
function showSubmitError(error) {
  const input = FIELD_INPUTS[error.field];
  if (input) {
    setFieldError(input, error.message);
  } else {
    showFormError(formError, describeError(error));
  }
}

// --- Eseménykezelők ---

function bindEvents() {
  form.addEventListener('submit', handleSubmit);

  // Ahogy a felhasználó javítja a mezőt, a hibája eltűnik
  clubSelect.addEventListener('change', () => clearFieldError(clubSelect));
  starGroup.addEventListener('change', () => clearFieldError(FIELD_INPUTS.star));
  opinionInput.addEventListener('input', () => clearFieldError(opinionInput));

  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
