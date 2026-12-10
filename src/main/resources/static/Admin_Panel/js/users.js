// users.js (Admin_Panel) – az admin Felhasználók oldal vezérlője: betöltés, szűrés, keresés, lapozás,
// tiltás / feloldás és a tanári rang megvonása (megerősítéssel). A kirajzolást a user-views.js végzi,
// a szűrést és a művelet-leírásokat a Shared/js/user-list.js és user-actions.js adja.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { getPageCount, getPageItems, renderPagination } from '../../Shared/js/pagination.js';
import { USER_ACTIONS } from '../../Shared/js/user-actions.js';
import { USER_FILTERS, countUsers, filterUsers } from '../../Shared/js/user-list.js';
import { getUsers, updateUser } from './api.js';
import { createReasonDialog } from './reason-dialog.js';
import {
  renderEmptyState, renderRange, renderRows, renderSummary,
} from './user-views.js';

const PAGE_SIZE = 8;

// Ezekhez az adminnak indokot kell megadnia (a napló rögzíti); a szerver is ellenőrzi
const REASON_ACTIONS = {
  tiltas: { note: 'A tiltott felhasználó nem tud belépni. A tiltás feloldható.' },
  diak: { note: 'Ha ő az iskola egyetlen tanára, az iskola tanár nélkül marad.' },
};

const user = requireLoggedInUser(['SUPERADMIN']);

const state = { users: [], filter: USER_FILTERS.ALL, query: '', page: 1 };

const tableBody = document.querySelector('#user-rows');
const feedbackElement = document.querySelector('#users-feedback');
const pageError = document.querySelector('#page-error');
const page = document.querySelector('#admin-page');
const dialog = document.querySelector('#action-dialog');
const confirmButton = document.querySelector('#action-confirm');

// A művelet, amelyhez éppen megerősítést kérünk: { action, target }
let pendingAction = null;
let reasonDialog = null;

async function start() {
  initAppShell({ activeKey: 'users', user, searchPlaceholder: 'Név vagy e-mail keresése...' });
  wirePageLinks();
  bindEvents();
  await loadUsers();
}

async function loadUsers() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    state.users = await getUsers(user.id);
    render();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

function render() {
  const filtered = filterUsers(state.users, state);
  const pageCount = getPageCount(filtered.length, PAGE_SIZE);
  state.page = Math.min(state.page, pageCount);
  const shown = getPageItems(filtered, state.page, PAGE_SIZE);

  renderSummary(countUsers(state.users));
  renderRows(tableBody, shown, user.id);
  renderEmptyState({ isEmpty: filtered.length === 0, hasAnyUser: state.users.length > 0 });
  renderRange({ page: state.page, pageSize: PAGE_SIZE, shownCount: shown.length, totalCount: filtered.length });
  renderPagination(document.querySelector('#pagination'), {
    page: state.page,
    pageCount,
    onPageSelect: (pageNumber) => {
      state.page = pageNumber;
      render();
    },
  });
}

// --- Műveletek ---

function startAction(action, targetId) {
  const target = state.users.find(({ id }) => id === targetId);
  const { confirm } = USER_ACTIONS[action];

  if (confirm === null) {
    runAction({ action, target });
    return;
  }
  if (action in REASON_ACTIONS) {
    askReason({ action, target });
    return;
  }

  pendingAction = { action, target };
  document.querySelector('#action-dialog-title').textContent = confirm.title;
  document.querySelector('#action-dialog-text').textContent = confirm.text(target.name);
  confirmButton.textContent = confirm.button;
  confirmButton.className = `btn btn--small ${confirm.isDanger ? 'btn--danger' : 'btn--action'}`;
  dialog.showModal();
}

// Indokos megerősítés: az ablak küldi el a kérést, a szerver indokhibája az ablakban jelenik meg
async function askReason({ action, target }) {
  const { confirm, success } = USER_ACTIONS[action];
  reasonDialog ??= createReasonDialog();

  const isDone = await reasonDialog.open({
    title: confirm.title,
    text: confirm.text(target.name),
    note: REASON_ACTIONS[action].note,
    confirmLabel: confirm.button,
    isDanger: confirm.isDanger,
    onSubmit: (reason) => updateUser({ userId: target.id, actorId: user.id, change: action, reason }),
  });

  if (isDone) {
    await refreshUsers();
    showFeedback(feedbackElement, success(target.name), 'success');
  }
}

async function refreshUsers() {
  try {
    state.users = await getUsers(user.id);
    render();
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
  }
}

async function runAction({ action, target }) {
  setBusy(true);

  try {
    await updateUser({ userId: target.id, actorId: user.id, change: action });
    state.users = await getUsers(user.id);
    render();
    showFeedback(feedbackElement, USER_ACTIONS[action].success(target.name), 'success');
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
  } finally {
    setBusy(false);
  }
}

async function confirmPendingAction() {
  const current = pendingAction;
  pendingAction = null;
  dialog.close();
  await runAction(current);
}

// Művelet közben a gombok le vannak tiltva, hogy ne lehessen kétszer elküldeni
function setBusy(isBusy) {
  page.setAttribute('aria-busy', String(isBusy));
  page.querySelectorAll('button').forEach((button) => {
    button.disabled = isBusy;
  });
}

// --- Eseménykezelők ---

function bindEvents() {
  tableBody.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button !== null) {
      startAction(button.dataset.action, Number(button.dataset.userId));
    }
  });

  confirmButton.addEventListener('click', confirmPendingAction);
  document.querySelector('#action-abort').addEventListener('click', () => dialog.close());

  document.querySelector('#user-filter').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-filter]');
    if (chip === null) {
      return;
    }
    document.querySelectorAll('#user-filter [data-filter]').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    state.filter = chip.dataset.filter;
    state.page = 1;
    render();
  });

  document.querySelector('#page-error-retry').addEventListener('click', loadUsers);
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    state.page = 1;
    render();
  });
}

if (user !== null) {
  start();
}
