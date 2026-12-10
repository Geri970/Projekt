// notices.js – a tanári Hirdetmények oldal vezérlője: lista, szűrés, új hirdetmény, szerkesztés, törlés.
// A kirajzolást a notice-views.js, a szűrést a notice-list.js, az ellenőrzést a notice-validate.js végzi.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import {
  clearFieldError, hideFormError, setFieldError, setSubmitting, showFormError,
} from '../../Shared/js/form-ui.js';
import {
  ApiError, createNotice, deleteNotice, getTeacherNotices, updateNotice,
} from './api.js';
import { ALL_TYPES, countByType, filterNotices } from './notice-list.js';
import { NOTICE_TYPE, getTypeKey } from './notice-types.js';
import { validateNotice } from './notice-validate.js';
import { renderCounts, renderEmptyState, renderNotices } from './notice-views.js';

const user = requireLoggedInUser(['TANAR']);

const state = {
  notices: [],
  type: ALL_TYPES,
  query: '',
  editedId: null, // szerkesztésnél a hirdetmény azonosítója, különben null (új hirdetmény)
};

const form = document.querySelector('#notice-form-card');
const inputs = {
  title: form.elements.namedItem('title'),
  content: form.elements.namedItem('content'),
};
const typeInputs = form.elements.namedItem('tipus'); // a három rádiógomb

const noticeList = document.querySelector('#notice-list');
const feedbackElement = document.querySelector('#notices-feedback');
const formError = document.querySelector('#form-error');
const pageError = document.querySelector('#page-error');
const page = document.querySelector('#teacher-page');
const submitButton = document.querySelector('#submit-button');
const cancelButton = document.querySelector('#cancel-edit');
const deleteDialog = document.querySelector('#delete-dialog');
const confirmButton = document.querySelector('#delete-confirm');
const abortButton = document.querySelector('#delete-abort');

// A hirdetmény, amelynek törlésére megerősítést kérünk
let noticeToDelete = null;

async function start() {
  initAppShell({ activeKey: 'notices', user, searchPlaceholder: 'Keresés a hirdetmények között...' });
  wirePageLinks();
  bindEvents();
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    state.notices = await getTeacherNotices(user.id);
    render();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

// --- Kirajzolás ---

function render() {
  const visible = filterNotices(state.notices, state);

  renderCounts(countByType(state.notices));
  renderNotices(noticeList, visible);
  renderEmptyState({ isEmpty: visible.length === 0, hasAnyNotice: state.notices.length > 0 });
}

// --- Űrlap: új hirdetmény / szerkesztés ---

function readFormValues() {
  return {
    title: inputs.title.value,
    content: inputs.content.value,
    tipus: typeInputs.value,
  };
}

function clearErrors() {
  Object.values(inputs).forEach(clearFieldError);
  hideFormError(formError);
}

// Beállítja az űrlap módját: új hirdetmény (notice === null) vagy egy meglévő szerkesztése
function setFormMode(notice) {
  clearErrors();
  state.editedId = notice === null ? null : notice.id;

  inputs.title.value = notice?.title ?? '';
  inputs.content.value = notice?.content ?? '';
  typeInputs.value = notice === null ? NOTICE_TYPE.INFO : getTypeKey(notice);

  document.querySelector('#form-title').textContent = notice === null ? 'Új hirdetmény' : 'Hirdetmény szerkesztése';
  submitButton.querySelector('.btn__label').textContent = notice === null ? 'Közzététel' : 'Mentés';
  cancelButton.hidden = notice === null;
}

function startEditing(noticeId) {
  setFormMode(state.notices.find(({ id }) => id === noticeId));
  inputs.title.focus(); // a böngésző az űrlaphoz görget
}

function showFieldErrors(errors) {
  Object.entries(errors).forEach(([field, message]) => setFieldError(inputs[field], message));
  inputs[Object.keys(errors)[0]].focus();
}

// A szerver mezőhibája a megfelelő mező alatt jelenik meg, minden más hiba az űrlap tetején
function showServerError(error) {
  if (error instanceof ApiError && error.field in inputs) {
    showFieldErrors({ [error.field]: error.message });
  } else {
    showFormError(formError, describeError(error));
  }
}

async function submitForm(event) {
  event.preventDefault();
  clearErrors();

  const values = readFormValues();
  const errors = validateNotice(values);
  if (Object.keys(errors).length > 0) {
    showFieldErrors(errors);
    return;
  }

  const wasEditing = state.editedId !== null;
  setSubmitting(submitButton, true);

  try {
    await saveNotice(values);
    state.notices = await getTeacherNotices(user.id);
    setFormMode(null);
    render();
    showFeedback(feedbackElement, wasEditing ? 'Hirdetmény módosítva.' : 'Hirdetmény közzétéve.', 'success');
  } catch (error) {
    showServerError(error);
  } finally {
    setSubmitting(submitButton, false);
  }
}

function saveNotice(noticeData) {
  if (state.editedId === null) {
    return createNotice({ teacherId: user.id, noticeData });
  }
  return updateNotice({ noticeId: state.editedId, teacherId: user.id, noticeData });
}

// --- Törlés ---

function askForDeleteConfirmation(noticeId) {
  noticeToDelete = state.notices.find(({ id }) => id === noticeId);
  document.querySelector('#delete-notice-title').textContent = noticeToDelete.title;
  deleteDialog.showModal();
}

async function confirmDelete() {
  setDialogBusy(true);

  try {
    await deleteNotice({ noticeId: noticeToDelete.id, teacherId: user.id });
    state.notices = await getTeacherNotices(user.id);
    if (state.editedId === noticeToDelete.id) {
      setFormMode(null); // a törölt hirdetményt szerkesztettük
    }
    render();
    showFeedback(feedbackElement, `Hirdetmény törölve: ${noticeToDelete.title}`, 'success');
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
  } finally {
    setDialogBusy(false);
    deleteDialog.close();
  }
}

function setDialogBusy(isBusy) {
  confirmButton.disabled = isBusy;
  abortButton.disabled = isBusy;
  confirmButton.textContent = isBusy ? 'Törlés...' : 'Törlés';
}

// --- Eseménykezelők ---

function bindEvents() {
  form.addEventListener('submit', submitForm);
  cancelButton.addEventListener('click', () => setFormMode(null));

  // A mező javítása közben a hibája eltűnik
  Object.values(inputs).forEach((input) => input.addEventListener('input', () => clearFieldError(input)));

  noticeList.addEventListener('click', (event) => {
    const editButton = event.target.closest('[data-edit]');
    const deleteButton = event.target.closest('[data-delete]');

    if (editButton !== null) {
      startEditing(Number(editButton.dataset.noticeId));
    } else if (deleteButton !== null) {
      askForDeleteConfirmation(Number(deleteButton.dataset.noticeId));
    }
  });

  confirmButton.addEventListener('click', confirmDelete);
  abortButton.addEventListener('click', () => deleteDialog.close());

  document.querySelector('#type-filter').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-type-filter]');
    if (chip === null) {
      return;
    }
    document.querySelectorAll('#type-filter [data-type-filter]').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    state.type = chip.dataset.typeFilter;
    render();
  });

  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    render();
  });
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---

if (user !== null) {
  start();
}
