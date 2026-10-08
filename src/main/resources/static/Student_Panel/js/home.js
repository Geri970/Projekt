// home.js – a diák főoldal vezérlője.
// Feladata: az adatok betöltése, az állapot (szűrők, rendezés, keresés) tartása,
// a felhasználói műveletek (jelentkezés, szűrés) kezelése. A kirajzolást a views.js végzi.

import { STUDENT_PAGE_ROLES, requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import {
  getClubs,
  getDashboard,
  getLatestNotice,
  getMyApplications,
} from './api.js';
import { filterAndSortClubs, getMostPopularClubs } from './club-list.js';
import { bindApplyButtons } from './club-actions.js';
import { describeError } from '../../Shared/js/feedback.js';
import { initStarRating } from './star-rating.js';
import { renderApplications, renderClubs, renderNotice, renderPopular, renderStats } from './views.js';

const POPULAR_CLUBS_COUNT = 5;

const user = requireLoggedInUser(STUDENT_PAGE_ROLES);

// --- Állapot ---
const state = {
  clubs: [],
  applications: [],
  category: 'ALL',
  query: '',
  sort: 'popularity',
};

const feedbackElement = document.querySelector('#home-feedback');
const pageError = document.querySelector('#page-error');
const clubList = document.querySelector('#club-list');

async function start() {
  initAppShell({ activeKey: 'home', user, searchPlaceholder: 'Szakkör keresése...' });
  document.querySelector('[data-greeting]').textContent = `Szia, ${user.username}!`;
  wirePageLinks();
  initStarRating(document.querySelector('#star-rating'));
  bindEvents();
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  clubList.setAttribute('aria-busy', 'true');

  try {
    // Egymástól függetlenek, ezért egyszerre indítjuk őket
    const [dashboard, notice] = await Promise.all([getDashboard(), getLatestNotice(), refreshClubData()]);
    renderStats(dashboard);
    renderNotice(notice);
  } catch (error) {
    showPageError(error);
  } finally {
    clubList.setAttribute('aria-busy', 'false');
  }
}

// A szakkörök és a jelentkezések együtt frissülnek (egy jelentkezés a létszámot is változtatja)
async function refreshClubData() {
  [state.clubs, state.applications] = await Promise.all([getClubs(), getMyApplications(user.id)]);
  renderClubSections();
}

function renderClubSections() {
  const appliedClubIds = new Set(state.applications.map((application) => application.clubId));
  const clubsById = new Map(state.clubs.map((club) => [club.id, club]));

  renderClubs(filterAndSortClubs(state.clubs, state), appliedClubIds);
  renderApplications(state.applications, clubsById);
  renderPopular(getMostPopularClubs(state.clubs, POPULAR_CLUBS_COUNT));
}

// --- Eseménykezelők ---

function bindEvents() {
  bindApplyButtons(clubList, {
    userId: user.id,
    feedbackElement,
    findClub: (clubId) => state.clubs.find((club) => club.id === clubId),
    reload: refreshClubData,
    rerender: renderClubSections,
  });
  document.querySelector('#category-filter').addEventListener('click', handleCategoryClick);
  document.querySelector('#club-sort').addEventListener('change', handleSortChange);
  document.querySelector('#notice-close').addEventListener('click', () => renderNotice(null));
  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
  document.addEventListener('shell:search', handleSearch);
}

function handleCategoryClick(event) {
  const chip = event.target.closest('[data-category]');
  if (chip === null) {
    return;
  }
  state.category = chip.dataset.category;
  document.querySelectorAll('#category-filter [data-category]').forEach((other) => {
    other.setAttribute('aria-pressed', String(other === chip));
  });
  renderClubSections();
}

function handleSortChange(event) {
  state.sort = event.target.value;
  renderClubSections();
}

function handleSearch(event) {
  state.query = event.detail;
  renderClubSections();
}

// --- Hibakezelés ---

function showPageError(error) {
  document.querySelector('#page-error-text').textContent = describeError(error);
  pageError.hidden = false;
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
// A bejelentkezés nélküli látogatót a requireLoggedInUser már átirányította, ilyenkor nincs több teendő
if (user !== null) {
  start();
}
