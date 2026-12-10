// schools.js – az admin Iskolák oldal vezérlője: a jóváhagyott iskolák és a kérelmek betöltése, szűrés, keresés, lapozás.
// A kirajzolást a school-views.js, a logikát a school-list.js végzi.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { getPageCount, getPageItems, renderPagination } from '../../Shared/js/pagination.js';
import { getAdminSchools, getSchoolRequests, suspendSchool, unsuspendSchool } from './api.js';
import { createReasonDialog } from './reason-dialog.js';
import { SCHOOL_FILTERS, filterSchools, mergeSchools } from './school-list.js';
import { renderEmptyState, renderRange, renderRows, renderSummary } from './school-views.js';

const PAGE_SIZE = 8;

const user = requireLoggedInUser(['SUPERADMIN']);

const state = { schools: [], filter: SCHOOL_FILTERS.ALL, query: '', page: 1 };

const page = document.querySelector('#admin-page');
const pageError = document.querySelector('#page-error');
const feedback = document.querySelector('#schools-feedback');
let reasonDialog = null;

async function start() {
  initAppShell({ activeKey: 'schools', user, searchPlaceholder: 'Iskola, település vagy OM keresése...' });
  wirePageLinks();
  bindEvents();
  await loadSchools();
}

async function loadSchools() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    const [schools, requests] = await Promise.all([getAdminSchools(user.id), getSchoolRequests(user.id)]);
    state.schools = mergeSchools(schools, requests);
    render();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

function render() {
  const filtered = filterSchools(state.schools, state);
  const pageCount = getPageCount(filtered.length, PAGE_SIZE);
  state.page = Math.min(state.page, pageCount);
  const shown = getPageItems(filtered, state.page, PAGE_SIZE);

  renderSummary(state.schools);
  renderRows(document.querySelector('#school-rows'), shown);
  renderEmptyState({ isEmpty: filtered.length === 0, hasAnySchool: state.schools.length > 0 });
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

// --- Felfüggesztés (indokkal) és visszaállítás ---

async function handleAction(button) {
  const school = state.schools.find(({ id }) => id === Number(button.dataset.schoolId));
  if (school === undefined) {
    return;
  }
  feedback.hidden = true;
  const done = button.dataset.action === 'suspend' ? await askSuspension(school) : await unsuspend(school, button);

  if (done) {
    await loadSchools();
  }
}

async function askSuspension(school) {
  reasonDialog ??= createReasonDialog();
  const isDone = await reasonDialog.open({
    title: 'Iskola felfüggesztése',
    text: `${school.name} felfüggesztésekor az iskolához nem lehet új szakkört létrehozni, csatlakozni vagy meghívót használni.`,
    note: 'A már bent lévő tanárok és diákok adatai megmaradnak. A művelet visszavonható.',
    confirmLabel: 'Felfüggesztés',
    onSubmit: (reason) => suspendSchool({ schoolId: school.id, actorId: user.id, reason }),
  });
  if (isDone) {
    showFeedback(feedback, `${school.name} felfüggesztve.`, 'success');
  }
  return isDone;
}

async function unsuspend(school, button) {
  button.disabled = true;
  try {
    await unsuspendSchool({ schoolId: school.id, actorId: user.id });
    showFeedback(feedback, `${school.name} visszaállítva.`, 'success');
    return true;
  } catch (error) {
    showFeedback(feedback, describeError(error), 'error');
    button.disabled = false;
    return false;
  }
}

function bindEvents() {
  document.querySelector('#school-rows').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button !== null) {
      handleAction(button);
    }
  });

  document.querySelector('#school-filter').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-filter]');
    if (chip === null) {
      return;
    }
    document.querySelectorAll('#school-filter [data-filter]').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    state.filter = chip.dataset.filter;
    state.page = 1;
    render();
  });

  document.querySelector('#page-error-retry').addEventListener('click', loadSchools);
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    state.page = 1;
    render();
  });
}

if (user !== null) {
  start();
}
