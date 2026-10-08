// applications.js – a Saját jelentkezéseim oldal vezérlője: betöltés, szűrés, visszavonás.
// A kirajzolást az application-views.js végzi.

import { STUDENT_PAGE_ROLES, requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { cancelApplication, getClubs, getMyApplications } from './api.js';
import { buildEntries, filterEntries } from './application-list.js';
import { renderApplicationCards, renderSummary } from './application-views.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';

const user = requireLoggedInUser(STUDENT_PAGE_ROLES);

const state = {
  clubs: [],
  applications: [],
  category: 'ALL',
  query: '',
};

const listElement = document.querySelector('#application-list');
const feedbackElement = document.querySelector('#applications-feedback');
const pageError = document.querySelector('#page-error');
const cancelDialog = document.querySelector('#cancel-dialog');
const confirmButton = document.querySelector('#cancel-confirm');
const abortButton = document.querySelector('#cancel-abort');

// A jelentkezés, amelynek visszavonásához éppen megerősítést kérünk
let entryToCancel = null;

async function start() {
  initAppShell({ activeKey: 'applications', user, searchPlaceholder: 'Jelentkezés keresése...' });
  wirePageLinks();
  bindEvents();
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  listElement.setAttribute('aria-busy', 'true');

  try {
    await refreshData();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    listElement.setAttribute('aria-busy', 'false');
  }
}

async function refreshData() {
  [state.clubs, state.applications] = await Promise.all([getClubs(), getMyApplications(user.id)]);
  render();
}

// --- Kirajzolás ---

function render() {
  const allEntries = buildEntries(state.applications, state.clubs);
  const shownEntries = filterEntries(allEntries, state);

  renderApplicationCards(listElement, shownEntries);
  renderSummary({ totalCount: allEntries.length, shownCount: shownEntries.length });
}

// --- Visszavonás ---

function askForCancelConfirmation(applicationId) {
  entryToCancel = buildEntries(state.applications, state.clubs)
    .find(({ application }) => application.id === applicationId);

  document.querySelector('#cancel-club-name').textContent = entryToCancel.club.name;
  cancelDialog.showModal();
}

async function confirmCancel() {
  const { application, club } = entryToCancel;
  setDialogBusy(true);

  try {
    await cancelApplication({ applicationId: application.id, userId: user.id });
    await refreshData();
    showFeedback(feedbackElement, `Jelentkezés visszavonva: ${club.name}`, 'success');
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
  } finally {
    setDialogBusy(false);
    cancelDialog.close();
  }
}

function setDialogBusy(isBusy) {
  confirmButton.disabled = isBusy;
  abortButton.disabled = isBusy;
  confirmButton.textContent = isBusy ? 'Küldés...' : 'Visszavonom';
}

// --- Eseménykezelők ---

function bindEvents() {
  listElement.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cancel]');
    if (button !== null) {
      askForCancelConfirmation(Number(button.dataset.applicationId));
    }
  });

  confirmButton.addEventListener('click', confirmCancel);
  abortButton.addEventListener('click', () => cancelDialog.close());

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
