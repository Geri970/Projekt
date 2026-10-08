// clubs.js – a tanári Szakkörök kezelése oldal vezérlője: betöltés, szűrés, törlés.
// A kirajzolást a club-views.js, a szűrést a club-list.js végzi.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { deleteClub, getTeacherClubs } from './api.js';
import { ALL_CATEGORIES, countCategories, filterClubs } from './club-list.js';
import { renderEmptyState, renderRows, renderSummary } from './club-views.js';
import { consumeFlashMessage } from './flash-message.js';

const user = requireLoggedInUser(['TANAR']);

const state = {
  clubs: [],
  category: ALL_CATEGORIES,
  query: '',
};

const tableBody = document.querySelector('#club-rows');
const feedbackElement = document.querySelector('#clubs-feedback');
const pageError = document.querySelector('#page-error');
const page = document.querySelector('#teacher-page');
const deleteDialog = document.querySelector('#delete-dialog');
const confirmButton = document.querySelector('#delete-confirm');
const abortButton = document.querySelector('#delete-abort');

// A szakkör, amelynek törléséhez éppen megerősítést kérünk
let clubToDelete = null;

async function start() {
  initAppShell({ activeKey: 'clubs', user, searchPlaceholder: 'Szakkör keresése...' });
  wirePageLinks();
  bindEvents();

  // Az űrlap mentés után ide irányít vissza, és üzenetet hagy ("Szakkör létrehozva")
  const flashMessage = consumeFlashMessage();
  if (flashMessage !== null) {
    showFeedback(feedbackElement, flashMessage, 'success');
  }

  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    state.clubs = await getTeacherClubs(user.id);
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
  const visible = filterClubs(state.clubs, state);

  renderSummary(countCategories(state.clubs));
  renderRows(tableBody, visible);
  renderEmptyState({ isEmpty: visible.length === 0, hasAnyClub: state.clubs.length > 0 });
}

// --- Törlés ---

function askForDeleteConfirmation(clubId) {
  clubToDelete = state.clubs.find(({ id }) => id === clubId);
  document.querySelector('#delete-club-name').textContent = clubToDelete.name;
  deleteDialog.showModal();
}

async function confirmDelete() {
  setDialogBusy(true);

  try {
    await deleteClub({ clubId: clubToDelete.id, teacherId: user.id });
    state.clubs = await getTeacherClubs(user.id);
    render();
    showFeedback(feedbackElement, `Szakkör törölve: ${clubToDelete.name}`, 'success');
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
  tableBody.addEventListener('click', (event) => {
    const button = event.target.closest('[data-delete]');
    if (button !== null) {
      askForDeleteConfirmation(Number(button.dataset.clubId));
    }
  });

  confirmButton.addEventListener('click', confirmDelete);
  abortButton.addEventListener('click', () => deleteDialog.close());

  document.querySelector('#category-filter').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-category]');
    if (chip === null) {
      return;
    }
    document.querySelectorAll('#category-filter [data-category]').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    state.category = chip.dataset.category;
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
