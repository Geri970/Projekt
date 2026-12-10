// requests.js – az Iskolakérelmek oldal vezérlője: betöltés, állapot szerinti szűrés, kiválasztás (?id=),
// a dokumentum megnyitása, a kérelem elfogadása (megerősítéssel) és elutasítása (indokkal).
// A kirajzolást a request-views.js végzi.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import {
  ApiError, approveRequest, getRequestDocument, getSchoolRequests, rejectRequest,
} from './api.js';
import {
  renderDetail, renderRequestList, renderStatusTabs, renderSummary, showDocumentError, showReasonError,
} from './request-views.js';

const user = requireLoggedInUser(['SUPERADMIN']);

const state = {
  requests: [],
  status: 'PENDING',
  selectedId: null,
  query: '',
};

const layout = document.querySelector('#requests-layout');
const page = document.querySelector('#admin-page');
const feedbackElement = document.querySelector('#requests-feedback');
const pageError = document.querySelector('#page-error');
const acceptDialog = document.querySelector('#accept-dialog');
const reasonField = document.querySelector('#reject-reason');

async function start() {
  initAppShell({ activeKey: 'requests', user, searchPlaceholder: 'Keresés a kérelmek között...' });
  wirePageLinks();
  bindEvents();
  state.selectedId = readIdFromUrl();
  await loadRequests();
}

function readIdFromUrl() {
  const id = Number(new URLSearchParams(window.location.search).get('id'));
  return Number.isInteger(id) && id > 0 ? id : null;
}

// --- Betöltés ---

async function loadRequests() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    state.requests = await getSchoolRequests(user.id);
    const selected = findSelected();
    if (selected !== undefined) {
      state.status = selected.statusz; // a dashboardról érkező link a kérelem saját fülére visz
      layout.dataset.mode = 'detail';
    }
    render();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

function findSelected() {
  return state.requests.find(({ id }) => id === state.selectedId);
}

// --- Kirajzolás ---

function render() {
  const visible = state.requests.filter((request) => request.statusz === state.status && matchesQuery(request));
  renderSummary(state.requests);
  renderStatusTabs(state.requests, state.status);
  renderRequestList(visible, state.selectedId);
  renderDetail(findSelected() ?? null);
}

// A felső sávba írt szöveg: az iskola neve, városa, azonosítója vagy a kérelmező neve
function matchesQuery({ name, varos, azonosito, kerelmezoNev }) {
  const query = state.query.trim().toLowerCase();
  return query === '' || [name, varos, azonosito, kerelmezoNev].some((text) => (text ?? '').toLowerCase().includes(query));
}

function select(requestId) {
  state.selectedId = requestId;
  layout.dataset.mode = 'detail';
  window.history.replaceState(null, '', `?id=${requestId}`);
  render();
  document.querySelector('#request-detail').focus();
}

// --- Műveletek ---

async function openDocument() {
  const request = findSelected();
  try {
    const blob = await getRequestDocument({ schoolId: request.id, actorId: user.id });
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000); // az új lapnak van ideje betölteni
  } catch (error) {
    showDocumentError(describeError(error));
  }
}

function askAcceptConfirmation() {
  const request = findSelected();
  document.querySelector('#accept-dialog-text').textContent =
    `${request.kerelmezoNev} az iskola alapító tanára lesz, a(z) ${request.name} pedig aktív iskola. Ezt később csak az iskola kezelheti.`;
  acceptDialog.showModal();
}

async function decide(runDecision, successMessage) {
  setBusy(true);
  try {
    await runDecision();
    state.requests = await getSchoolRequests(user.id);
    render();
    showFeedback(feedbackElement, successMessage, 'success');
  } catch (error) {
    handleDecisionError(error);
  } finally {
    setBusy(false);
  }
}

async function acceptSelected() {
  acceptDialog.close();
  const request = findSelected();
  await decide(
    () => approveRequest({ schoolId: request.id, actorId: user.id }),
    `${request.name} elfogadva: ${request.kerelmezoNev} mostantól az iskola alapító tanára.`,
  );
}

async function rejectSelected() {
  const request = findSelected();
  const reason = reasonField.value.trim();
  showReasonError(null);

  if (reason === '') {
    showReasonError('Az elutasítás indokát meg kell adni!');
    reasonField.focus();
    return;
  }
  await decide(
    () => rejectRequest({ schoolId: request.id, actorId: user.id, reason }),
    `${request.name} kérelmét elutasítottad.`,
  );
}

// A szerver "reason" mezőhibája az indok mező alatt, minden más a lap tetején jelenik meg
function handleDecisionError(error) {
  if (error instanceof ApiError && error.field === 'reason') {
    showReasonError(error.message);
    reasonField.focus();
    return;
  }
  showFeedback(feedbackElement, describeError(error), 'error');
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
  document.querySelector('#request-items').addEventListener('click', (event) => {
    const button = event.target.closest('[data-request-id]');
    if (button !== null) {
      select(Number(button.dataset.requestId));
    }
  });

  document.querySelector('#status-tabs').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-status]');
    if (chip !== null) {
      state.status = chip.dataset.status;
      render();
    }
  });

  document.querySelector('#detail-back').addEventListener('click', () => {
    layout.dataset.mode = 'list';
  });
  document.querySelector('#doc-open').addEventListener('click', openDocument);
  document.querySelector('#accept-button').addEventListener('click', askAcceptConfirmation);
  document.querySelector('#accept-confirm').addEventListener('click', acceptSelected);
  document.querySelector('#accept-abort').addEventListener('click', () => acceptDialog.close());
  document.querySelector('#reject-button').addEventListener('click', rejectSelected);
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    render();
  });
  document.querySelector('#page-error-retry').addEventListener('click', loadRequests);
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
