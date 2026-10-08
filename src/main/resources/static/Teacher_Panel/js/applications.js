// applications.js – a tanári Jelentkezések kezelése oldal vezérlője:
// betöltés, szűrés, kijelölés, jóváhagyás / elutasítás (egyenként és tömegesen).
// A kirajzolást az application-views.js, a szűrést az application-list.js végzi.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { getTeacherApplications, updateApplicationStatus } from './api.js';
import { ALL_CLUBS, countByStatus, filterApplications, listClubs } from './application-list.js';
import {
  renderClubOptions, renderEmptyState, renderRows, renderSelection, renderStats, renderTabs,
} from './application-views.js';

const user = requireLoggedInUser(['TANAR']);

// A szakkörlista "Jelentkezők" gombja ?club=3 címmel nyitja meg az oldalt: akkor az a szakkör van előre kiválasztva
const requestedClubId = Number(new URLSearchParams(window.location.search).get('club')) || ALL_CLUBS;

const state = {
  applications: [],
  status: APPLICATION_STATUS.PENDING,
  clubId: requestedClubId,
  query: '',
  selectedIds: new Set(),
};

const tableBody = document.querySelector('#application-rows');
const clubSelect = document.querySelector('#club-filter');
const feedbackElement = document.querySelector('#applications-feedback');
const pageError = document.querySelector('#page-error');
const page = document.querySelector('#teacher-page');

async function start() {
  initAppShell({ activeKey: 'applications', user, searchPlaceholder: 'Diák vagy szakkör keresése...' });
  wirePageLinks();
  bindEvents();
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    state.applications = await getTeacherApplications(user.id);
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
  const clubs = listClubs(state.applications);
  // Olyan szakkör, amelyre még nincs jelentkezés, nem szűrhető (nem lenne a legördülőben)
  if (!clubs.some(({ id }) => id === state.clubId)) {
    state.clubId = ALL_CLUBS;
  }

  const visible = filterApplications(state.applications, state);
  const counts = countByStatus(state.applications);

  // Ha a lista változott (döntés után), a már nem látható sorok kijelölése is megszűnik
  const visibleIds = visible.map(({ id }) => id);
  state.selectedIds = new Set(visibleIds.filter((id) => state.selectedIds.has(id)));

  renderStats(counts);
  renderTabs(counts, state.status);
  renderClubOptions(clubSelect, clubs, state.clubId);
  renderRows(tableBody, visible, state.selectedIds);
  renderEmptyState({ isEmpty: visible.length === 0, hasAnyApplication: state.applications.length > 0 });
  renderSelection({ visibleIds, selectedIds: state.selectedIds, status: state.status });
}

// --- Döntések ---

// A kijelölt (vagy az egy) jelentkezés állapotának módosítása. Ha egy módosítás hibás
// (pl. betelt a szakkör), a többit akkor is elvégezzük, a végén összesítünk.
async function decide(applicationIds, statusz) {
  setBusy(true);

  const results = await Promise.allSettled(applicationIds.map((applicationId) => (
    updateApplicationStatus({ applicationId, teacherId: user.id, statusz })
  )));

  const failures = results.filter(({ status }) => status === 'rejected');
  try {
    await refreshData();
  } catch (error) {
    failures.push({ reason: error });
  }
  setBusy(false);

  reportResult({ total: applicationIds.length, failures, statusz });
}

async function refreshData() {
  state.applications = await getTeacherApplications(user.id);
  render();
}

function reportResult({ total, failures, statusz }) {
  if (failures.length === 0) {
    const verb = statusz === APPLICATION_STATUS.APPROVED ? 'jóváhagyva' : 'elutasítva';
    showFeedback(feedbackElement, `${total} jelentkezés ${verb}.`, 'success');
    return;
  }
  const succeeded = total - failures.length;
  const prefix = total > 1 ? `${succeeded}/${total} sikerült. ` : '';
  showFeedback(feedbackElement, prefix + describeError(failures[0].reason), 'error');
}

// Döntés közben a gombok le vannak tiltva, hogy ne lehessen kétszer elküldeni
function setBusy(isBusy) {
  page.setAttribute('aria-busy', String(isBusy));
  page.querySelectorAll('button, select, input[type="checkbox"]').forEach((control) => {
    control.disabled = isBusy;
  });
}

// --- Eseménykezelők ---

function bindEvents() {
  document.querySelector('#status-tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-status-tab]');
    if (tab !== null) {
      state.status = tab.dataset.statusTab;
      state.selectedIds.clear();
      render();
    }
  });

  clubSelect.addEventListener('change', () => {
    state.clubId = clubSelect.value === ALL_CLUBS ? ALL_CLUBS : Number(clubSelect.value);
    state.selectedIds.clear();
    render();
  });

  tableBody.addEventListener('click', (event) => {
    const approve = event.target.closest('[data-approve]');
    const reject = event.target.closest('[data-reject]');
    if (approve !== null) {
      decide([Number(approve.dataset.applicationId)], APPLICATION_STATUS.APPROVED);
    } else if (reject !== null) {
      decide([Number(reject.dataset.applicationId)], APPLICATION_STATUS.REJECTED);
    }
  });

  tableBody.addEventListener('change', (event) => {
    if (event.target.matches('[data-select]')) {
      toggleSelection(Number(event.target.value), event.target.checked);
    }
  });

  document.querySelector('#select-all').addEventListener('change', (event) => {
    filterApplications(state.applications, state).forEach(({ id }) => toggleSelection(id, event.target.checked, false));
    render();
  });

  document.querySelector('#bulk-approve').addEventListener('click', () => decide([...state.selectedIds], APPLICATION_STATUS.APPROVED));
  document.querySelector('#bulk-reject').addEventListener('click', () => decide([...state.selectedIds], APPLICATION_STATUS.REJECTED));

  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    render();
  });
}

function toggleSelection(applicationId, isSelected, shouldRender = true) {
  if (isSelected) {
    state.selectedIds.add(applicationId);
  } else {
    state.selectedIds.delete(applicationId);
  }
  if (shouldRender) {
    render();
  }
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
