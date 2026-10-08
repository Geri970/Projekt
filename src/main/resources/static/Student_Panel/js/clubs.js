// clubs.js – a Szakkörök oldal vezérlője: betöltés, szűrés, rendezés, lapozás, jelentkezés.
// A kártyát a club-card.js, a lapozót a pagination.js rajzolja.

import { STUDENT_PAGE_ROLES, requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { getClubs, getMyApplications } from './api.js';
import { buildClubCard } from './club-card.js';
import { bindApplyButtons } from './club-actions.js';
import {
  filterAndSortClubs,
  filterByDayAndPlace,
  getAvailableDays,
  getAvailablePlaces,
} from './club-list.js';
import { describeError } from '../../Shared/js/feedback.js';
import { getPageCount, getPageItems, renderPagination } from '../../Shared/js/pagination.js';

const PAGE_SIZE = 6;

const user = requireLoggedInUser(STUDENT_PAGE_ROLES);

const state = {
  clubs: [],
  applications: [],
  category: 'ALL',
  day: '',
  place: '',
  sort: 'popularity',
  query: '',
  page: 1,
};

const clubList = document.querySelector('#club-list');
const feedbackElement = document.querySelector('#clubs-feedback');
const pageError = document.querySelector('#page-error');

async function start() {
  initAppShell({ activeKey: 'clubs', user, searchPlaceholder: 'Szakkör keresése...' });
  wirePageLinks();
  bindEvents();
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  clubList.setAttribute('aria-busy', 'true');

  try {
    await refreshData();
    fillFilterOptions();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    clubList.setAttribute('aria-busy', 'false');
  }
}

async function refreshData() {
  [state.clubs, state.applications] = await Promise.all([getClubs(), getMyApplications(user.id)]);
  render();
}

// A "Nap" és "Helyszín" legördülők az adatokban szereplő értékekből épülnek
function fillFilterOptions() {
  fillSelect(document.querySelector('#filter-day'), getAvailableDays(state.clubs));
  fillSelect(document.querySelector('#filter-place'), getAvailablePlaces(state.clubs));
}

function fillSelect(select, values) {
  const options = values.map((value) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    return option;
  });
  select.append(...options);
}

// --- Kirajzolás ---

function render() {
  const matchingClubs = filterAndSortClubs(filterByDayAndPlace(state.clubs, state), state);
  const pageCount = getPageCount(matchingClubs.length, PAGE_SIZE);
  state.page = Math.min(state.page, pageCount); // szűrés után ne maradjunk egy már nem létező oldalon

  const appliedClubIds = new Set(state.applications.map((application) => application.clubId));
  const cards = getPageItems(matchingClubs, state.page, PAGE_SIZE)
    .map((club) => buildClubCard(club, { variant: 'catalog', isApplied: appliedClubIds.has(club.id) }));

  clubList.replaceChildren(...cards);
  wirePageLinks(clubList);

  document.querySelector('#club-empty').hidden = matchingClubs.length > 0;
  document.querySelector('#clubs-count').textContent = `${matchingClubs.length} elérhető lehetőség · válaszd ki, amelyik érdekel`;
  renderPagination(document.querySelector('#pagination'), {
    page: state.page,
    pageCount,
    onPageSelect: (page) => {
      state.page = page;
      render();
    },
  });
}

// Szűrőváltozás után mindig az első oldalra ugrunk
function changeFilter(change) {
  Object.assign(state, change, { page: 1 });
  render();
}

// --- Eseménykezelők ---

function bindEvents() {
  bindApplyButtons(clubList, {
    userId: user.id,
    feedbackElement,
    findClub: (clubId) => state.clubs.find((club) => club.id === clubId),
    reload: refreshData,
    rerender: render,
  });

  document.querySelector('#category-filter').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-category]');
    if (chip === null) {
      return;
    }
    document.querySelectorAll('#category-filter [data-category]').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    changeFilter({ category: chip.dataset.category });
  });

  document.querySelector('#filter-day').addEventListener('change', (event) => changeFilter({ day: event.target.value }));
  document.querySelector('#filter-place').addEventListener('change', (event) => changeFilter({ place: event.target.value }));
  document.querySelector('#club-sort').addEventListener('change', (event) => changeFilter({ sort: event.target.value }));
  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
  document.addEventListener('shell:search', (event) => changeFilter({ query: event.detail }));
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
