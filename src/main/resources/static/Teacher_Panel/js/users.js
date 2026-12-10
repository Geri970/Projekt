// users.js – a tanári Diákok és felhasználók oldal vezérlője: betöltés, szűrés, lapozás és a műveletek
// (tanárrá / diákká tétel, tiltás, törlés), az iskola csatlakozási kérelmei és az iskolakezelő ablakok (meghívó, tanár hozzáadása, kilépés).
// A kirajzolást a user-views.js / request-views.js, a szűrést a Shared/js/user-list.js végzi.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { getPageCount, getPageItems, renderPagination } from '../../Shared/js/pagination.js';
import { deleteUser, getUsers, updateUser } from './api.js';
import { decideJoinRequest, getJoinRequests, getMySchool } from './school-api.js';
import { initInviteDialog } from './invite-dialog.js';
import { initLeaveDialog } from './leave-dialog.js';
import { initTeacherDialog } from './teacher-dialog.js';
import { renderRequestCount, renderRequests } from './request-views.js';
import { USER_ACTIONS } from '../../Shared/js/user-actions.js';
import { USER_FILTERS, countUsers, filterUsers } from '../../Shared/js/user-list.js';
import {
  renderEmptyState, renderRange, renderRows, renderSummary,
} from './user-views.js';

const PAGE_SIZE = 8;

const user = requireLoggedInUser(['TANAR']);

const state = {
  users: [],
  filter: USER_FILTERS.ALL,
  query: '',
  page: 1,
  schoolId: null,
  requests: [],
  view: 'users',
};

const tableBody = document.querySelector('#user-rows');
const feedbackElement = document.querySelector('#users-feedback');
const pageError = document.querySelector('#page-error');
const page = document.querySelector('#teacher-page');
const dialog = document.querySelector('#action-dialog');
const confirmButton = document.querySelector('#action-confirm');
const abortButton = document.querySelector('#action-abort');
const usersPanel = document.querySelector('#users-panel');
const requestsPanel = document.querySelector('#requests-panel');

// A művelet, amelyhez éppen megerősítést kérünk: { action, target }
let pendingAction = null;

async function start() {
  initAppShell({ activeKey: 'users', user, searchPlaceholder: 'Név vagy e-mail keresése...' });
  wirePageLinks();
  bindEvents();
  await loadPage();
}

// Az iskola nélküli tanárnak nincs mit kezelnie: az iskolakezelő gombok és a kérelmek rejtve maradnak
function showNoSchool() {
  document.querySelector('#no-school').hidden = false;
  document.querySelector('#school-actions').hidden = true;
  document.querySelector('.view-tabs').hidden = true;
  usersPanel.hidden = true;
}

function initSchoolTools() {
  const actorId = user.id;
  const invite = initInviteDialog({ schoolId: state.schoolId, actorId });
  const teacher = initTeacherDialog({
    getStudents: () => state.users.filter(({ role, banned }) => role === 'DIAK' && !banned),
    onPick: (userId) => startAction('tanar', userId),
  });
  const leave = initLeaveDialog({
    userId: actorId,
    isLastTeacher: () => state.users.filter(({ role }) => role === 'TANAR').length <= 1,
  });

  document.querySelector('#invite-open').addEventListener('click', invite.open);
  document.querySelector('#teacher-open').addEventListener('click', teacher.open);
  document.querySelector('#leave-open').addEventListener('click', leave.open);
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    if (state.schoolId === null) {
      const school = await getMySchool(user.id);
      if (school.schoolId === null) {
        showNoSchool();
        return;
      }
      state.schoolId = school.schoolId;
      initSchoolTools();
    }
    await refreshData();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

// A felhasználók és a függő kérelmek együtt frissülnek (egy kérelem elfogadása új felhasználót ad a listához)
async function refreshData() {
  [state.users, state.requests] = await Promise.all([
    getUsers(user.id),
    getJoinRequests({ schoolId: state.schoolId, actorId: user.id }),
  ]);
  render();
}

// --- Kirajzolás ---

function render() {
  renderRequestCount(state.requests.length);
  renderRequests(document.querySelector('#request-list'), state.requests);

  const filtered = filterUsers(state.users, state);
  const pageCount = getPageCount(filtered.length, PAGE_SIZE);
  state.page = Math.min(state.page, pageCount); // törlés vagy szűrés után ne maradjon üres oldalon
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

  pendingAction = { action, target };
  document.querySelector('#action-dialog-title').textContent = confirm.title;
  document.querySelector('#action-dialog-text').textContent = confirm.text(target.name);
  confirmButton.textContent = confirm.button;
  confirmButton.className = `btn btn--small ${confirm.isDanger ? 'btn--danger' : 'btn--action'}`;
  dialog.showModal();
}

async function runAction({ action, target }) {
  setBusy(true);

  try {
    if (action === 'delete') {
      await deleteUser({ userId: target.id, actorId: user.id });
    } else {
      await updateUser({ userId: target.id, actorId: user.id, change: action });
    }
    await refreshData();
    showFeedback(feedbackElement, USER_ACTIONS[action].success(target.name), 'success');
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
  } finally {
    setBusy(false);
  }
}

// Csatlakozási kérelem elfogadása / elutasítása
async function decideRequest(membershipId, decision) {
  const request = state.requests.find(({ id }) => id === membershipId);
  setBusy(true);

  try {
    await decideJoinRequest({ membershipId, actorId: user.id, decision });
    await refreshData();
    const message = decision === 'approve'
      ? `${request.userName} csatlakozott az iskolához.`
      : `${request.userName} kérelmét elutasítottad.`;
    showFeedback(feedbackElement, message, 'success');
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
  } finally {
    setBusy(false);
  }
}

function selectView(view) {
  state.view = view;
  usersPanel.hidden = view !== 'users';
  requestsPanel.hidden = view !== 'requests';
  document.querySelectorAll('.view-tabs__tab').forEach((tab) => {
    const isActive = tab.id === `tab-${view}`;
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
  });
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

  document.querySelector('#tab-users').addEventListener('click', () => selectView('users'));
  document.querySelector('#tab-requests').addEventListener('click', () => selectView('requests'));
  document.querySelector('#request-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-decision]');
    if (button !== null) {
      decideRequest(Number(button.dataset.membershipId), button.dataset.decision);
    }
  });

  confirmButton.addEventListener('click', confirmPendingAction);
  abortButton.addEventListener('click', () => dialog.close());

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

  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    state.page = 1;
    render();
  });
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
