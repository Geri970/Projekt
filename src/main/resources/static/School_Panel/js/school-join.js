// school-join.js – a Csatlakozás iskolához oldal vezérlője: betöltés, keresés és szűrés, kérelem küldése és visszavonása.
// A kirajzolást a join-views.js, a helyzet kiértékelését a school-situation.js végzi.

import { STUDENT_PAGE_ROLES, requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { cancelJoinRequest, getApprovedSchools, getMyFoundedSchools, getMyMemberships, requestToJoin } from './api.js';
import { describeSituation, getBlockReason } from './school-situation.js';
import { pickJoinState, renderJoinState, renderSchoolCards, renderTypeFilter } from './join-views.js';
import { pageUrl } from '../../Shared/js/paths.js';
import { syncRoleWithServer } from './role-sync.js';

const user = requireLoggedInUser(STUDENT_PAGE_ROLES);

const state = {
  schools: [],
  situation: describeSituation([], []),
  query: '',
  type: 'ALL',
  // Elutasított kérelem után az "Új csatlakozási kérelem" gombbal újra a lista látszik
  forceList: false,
};

const listElement = document.querySelector('#school-list');
const searchInput = document.querySelector('#school-search');
const feedbackElement = document.querySelector('#join-feedback');
const pageError = document.querySelector('#page-error');

async function start() {
  initAppShell({ activeKey: 'createSchool', user, searchPlaceholder: 'Iskola keresése...' });
  wirePageLinks();
  renderTypeFilter(document.querySelector('#type-filter'));
  bindEvents();
  if (await syncRoleWithServer(user, pageUrl('schoolForm'))) {
    return;
  }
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
  const [schools, memberships, founded] = await Promise.all([
    getApprovedSchools(), getMyMemberships(user.id), getMyFoundedSchools(user.id),
  ]);
  state.schools = schools;
  state.situation = describeSituation(memberships, founded);
  render();
}

// --- Kirajzolás ---

// Név, település vagy OM azonosító (kis- és nagybetűre nem érzékeny) és intézménytípus szerint szűr
function filterSchools({ schools, query, type }) {
  const needle = query.trim().toLowerCase();
  return schools
    .filter((school) => type === 'ALL' || school.intezmenyTipus === type)
    .filter(({ name, varos, omAzonosito }) => `${name} ${varos} ${omAzonosito ?? ''}`.toLowerCase().includes(needle));
}

function render() {
  const joinState = state.forceList ? null : pickJoinState(state.situation);
  document.querySelector('#join-state').hidden = joinState === null;
  document.querySelector('#join-list').hidden = joinState !== null;

  if (joinState !== null) {
    renderJoinState(joinState);
    return;
  }

  const shown = filterSchools(state);
  renderSchoolCards(listElement, shown, {
    blockedReason: getBlockReason(state.situation),
    pendingSchoolId: state.situation.pending?.schoolId ?? null,
  });
  document.querySelector('#school-empty').hidden = state.schools.length > 0;
  document.querySelector('#school-no-match').hidden = state.schools.length === 0 || shown.length > 0;
}

// --- Műveletek ---

async function sendRequest(schoolId) {
  try {
    await requestToJoin({ userId: user.id, schoolId });
    state.forceList = false;
    await refreshData();
    focusStateTitle();
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
    await refreshData().catch(() => {}); // a helyzet közben megváltozhatott (pl. már van függő kérelem)
  }
}

async function cancelRequest(membershipId) {
  try {
    await cancelJoinRequest({ membershipId, userId: user.id });
    await refreshData();
    showFeedback(feedbackElement, 'A kérelmet visszavontad.', 'success');
  } catch (error) {
    showFeedback(feedbackElement, describeError(error), 'error');
  }
}

// Az állapotváltás után a képernyőolvasó az új állapot címét olvassa fel
function focusStateTitle() {
  document.querySelector('#join-state-title').focus();
}

// --- Eseménykezelők ---

function bindEvents() {
  listElement.addEventListener('click', (event) => {
    const button = event.target.closest('[data-join]');
    if (button !== null && !button.disabled) {
      sendRequest(Number(button.dataset.schoolId));
    }
  });

  document.querySelector('#join-state-actions').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button === null) {
      return;
    }
    if (button.dataset.action === 'cancel') {
      cancelRequest(Number(button.dataset.membershipId));
    } else {
      state.forceList = true;
      render();
      searchInput.focus();
    }
  });

  document.querySelector('#type-filter').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-type]');
    if (chip === null) {
      return;
    }
    document.querySelectorAll('#type-filter [data-type]').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    state.type = chip.dataset.type;
    render();
  });

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    render();
  });

  // A felső sáv keresője ugyanazt a keresést vezérli
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    searchInput.value = event.detail;
    render();
  });

  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
