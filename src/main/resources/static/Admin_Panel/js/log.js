// log.js – az admin Napló oldal vezérlője: betöltés, szűrés kategória szerint, keresés, lapozás és CSV-mentés.
// A kirajzolást a log-views.js, a logikát a log-list.js végzi. A napló csak olvasható: módosító művelet nincs.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError } from '../../Shared/js/feedback.js';
import { buildCsv, downloadCsv } from '../../Shared/js/csv.js';
import { getPageCount, getPageItems, renderPagination } from '../../Shared/js/pagination.js';
import { getAuditLog } from './api.js';
import { LOG_CATEGORIES } from './log-labels.js';
import { LOG_CSV_COLUMNS, filterLog, toCsvRows } from './log-list.js';
import { renderEmptyState, renderRange, renderRows, renderSummary } from './log-views.js';

const PAGE_SIZE = 10;

const user = requireLoggedInUser(['SUPERADMIN']);

const state = { entries: [], category: LOG_CATEGORIES.ALL, query: '', page: 1 };

const page = document.querySelector('#admin-page');
const pageError = document.querySelector('#page-error');
const exportButton = document.querySelector('#log-export');

async function start() {
  initAppShell({ activeKey: 'log', user, searchPlaceholder: 'Keresés a naplóban...' });
  wirePageLinks();
  bindEvents();
  await loadLog();
}

async function loadLog() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    state.entries = await getAuditLog(user.id);
    render();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

function render() {
  const filtered = filterLog(state.entries, state);
  const pageCount = getPageCount(filtered.length, PAGE_SIZE);
  state.page = Math.min(state.page, pageCount);
  const shown = getPageItems(filtered, state.page, PAGE_SIZE);

  renderSummary(state.entries.length);
  renderRows(document.querySelector('#log-rows'), shown);
  renderEmptyState({ isEmpty: filtered.length === 0, hasAnyEntry: state.entries.length > 0 });
  renderRange({ page: state.page, pageSize: PAGE_SIZE, shownCount: shown.length, totalCount: filtered.length });
  renderPagination(document.querySelector('#pagination'), {
    page: state.page,
    pageCount,
    onPageSelect: (pageNumber) => {
      state.page = pageNumber;
      render();
    },
  });
  exportButton.disabled = filtered.length === 0;
}

// A CSV a képernyőn lévő szűrést követi (az összes oldal, nem csak az aktuális)
function exportCsv() {
  const rows = toCsvRows(filterLog(state.entries, state));
  const today = new Date().toISOString().slice(0, 10);
  downloadCsv(`edusphere-naplo-${today}.csv`, buildCsv(LOG_CSV_COLUMNS, rows));
}

function bindEvents() {
  document.querySelector('#log-filter').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-category]');
    if (chip === null) {
      return;
    }
    document.querySelectorAll('#log-filter [data-category]').forEach((other) => {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    state.category = chip.dataset.category;
    state.page = 1;
    render();
  });

  exportButton.addEventListener('click', exportCsv);
  document.querySelector('#page-error-retry').addEventListener('click', loadLog);
  document.addEventListener('shell:search', (event) => {
    state.query = event.detail;
    state.page = 1;
    render();
  });
}

if (user !== null) {
  start();
}
