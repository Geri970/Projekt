// club-detail.js – a Szakkör részletei oldal vezérlője.
// A szakkör azonosítóját a cím ?id= része adja (pl. club-detail.html?id=3).

import { STUDENT_PAGE_ROLES, requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { ApiError, getClub, getClubRatings, getMyApplications } from './api.js';
import { bindApplyButtons } from './club-actions.js';
import { renderClub } from './detail-views.js';
import { describeError } from '../../Shared/js/feedback.js';

const user = requireLoggedInUser(STUDENT_PAGE_ROLES);

const content = document.querySelector('#detail-content');
const pageError = document.querySelector('#page-error');

// A jelenleg megjelenített adatok (a jelentkezés után újratöltjük)
const state = { club: null, ratings: [], applications: [] };

async function start() {
  initAppShell({ activeKey: 'clubs', user, searchPlaceholder: 'Szakkör keresése...' });

  const clubId = readClubIdFromUrl();
  if (clubId === null) {
    showError(new ApiError('Ez a szakkör nem található.'));
    return;
  }

  bindApplyButtons(content, {
    userId: user.id,
    feedbackElement: document.querySelector('#detail-feedback'),
    findClub: () => state.club,
    reload: () => loadClub(clubId),
    rerender: renderPage,
  });

  try {
    await loadClub(clubId);
  } catch (error) {
    showError(error);
  }
}

function readClubIdFromUrl() {
  const clubId = Number(new URLSearchParams(window.location.search).get('id'));
  return Number.isInteger(clubId) && clubId > 0 ? clubId : null;
}

async function loadClub(clubId) {
  [state.club, state.ratings, state.applications] = await Promise.all([
    getClub(clubId),
    getClubRatings(clubId),
    getMyApplications(user.id),
  ]);
  renderPage();
}

function renderPage() {
  const isApplied = state.applications.some((application) => application.clubId === state.club.id);
  renderClub(state.club, state.ratings, isApplied);
  pageError.hidden = true;
  content.hidden = false;
  wirePageLinks(content);
}

function showError(error) {
  content.hidden = true;
  document.querySelector('#page-error-text').textContent = describeError(error);
  pageError.hidden = false;
  wirePageLinks(pageError);
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
