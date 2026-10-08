// application-views.js – a tanári jelentkezéslista kirajzolása.
// A sorokat a HTML-ben lévő <template>-ből másoljuk, a szöveget textContent-tel írjuk be
// (a szerverről érkező nevek így nem tudnak HTML-t becsempészni).

import { APPLICATION_STATUS, getStatusView } from '../../Shared/js/application-status.js';
import { formatTimeAgo } from '../../Shared/js/format.js';
import { fillAvatar } from '../../Shared/js/person-avatar.js';

// Állapot -> milyen döntési gombok jelenjenek meg. A már jóváhagyott jelentkezést elutasítani,
// az elutasítottat jóváhagyni lehet, a függőben lévőn mindkettő elérhető.
const DECISIONS_BY_STATUS = {
  [APPLICATION_STATUS.PENDING]: { approve: true, reject: true },
  [APPLICATION_STATUS.APPROVED]: { approve: false, reject: true },
  [APPLICATION_STATUS.REJECTED]: { approve: true, reject: false },
};

export function renderStats(counts) {
  document.querySelectorAll('[data-stat]').forEach((element) => {
    element.textContent = counts[element.dataset.stat];
  });
}

export function renderTabs(counts, activeStatus) {
  document.querySelectorAll('[data-status-tab]').forEach((tab) => {
    const status = tab.dataset.statusTab;
    tab.setAttribute('aria-pressed', String(status === activeStatus));
    // A függőben lévők számát a terv a fülön is mutatja
    tab.querySelector('[data-tab-count]').textContent = status === APPLICATION_STATUS.PENDING ? ` (${counts[status]})` : '';
  });
}

export function renderClubOptions(select, clubs, selectedClubId) {
  const allOption = select.querySelector('option[value="ALL"]');
  select.replaceChildren(allOption, ...clubs.map(({ id, name }) => {
    const option = document.createElement('option');
    option.value = String(id);
    option.textContent = name;
    return option;
  }));
  select.value = String(selectedClubId);
}

// selectedIds: a kijelölt jelentkezések azonosítói (Set)
export function renderRows(tbody, applications, selectedIds) {
  const template = document.querySelector('#application-row-template');
  const rows = applications.map((application) => createRow(template, application, selectedIds.has(application.id)));
  tbody.replaceChildren(...rows);
}

function createRow(template, application, isSelected) {
  const row = template.content.firstElementChild.cloneNode(true);
  const statusView = getStatusView(application);
  const decisions = DECISIONS_BY_STATUS[application.statusz] ?? DECISIONS_BY_STATUS[APPLICATION_STATUS.PENDING];

  const checkbox = row.querySelector('[data-select]');
  checkbox.value = application.id;
  checkbox.checked = isSelected;
  checkbox.setAttribute('aria-label', `${application.userName} kijelölése`);

  fillAvatar(row.querySelector('[data-avatar]'), application.userName, application.userId);

  row.querySelector('[data-name]').textContent = application.userName;
  row.querySelector('[data-email]').textContent = application.userEmail;
  row.querySelector('[data-club]').textContent = application.clubName;
  row.querySelector('[data-ago]').textContent = formatTimeAgo(application.jelentkezesDatum);

  const statusPill = row.querySelector('[data-status]');
  statusPill.textContent = statusView.label;
  statusPill.classList.add(`status-pill--${statusView.modifier}`);

  setDecisionButton(row.querySelector('[data-approve]'), decisions.approve, application, 'jóváhagyása');
  setDecisionButton(row.querySelector('[data-reject]'), decisions.reject, application, 'elutasítása');

  return row;
}

function setDecisionButton(button, isAvailable, application, actionLabel) {
  button.hidden = !isAvailable;
  button.dataset.applicationId = application.id;
  button.setAttribute('aria-label', `${application.userName} jelentkezésének ${actionLabel}`);
}

// Az összes-kijelölő jelölőnégyzet és a tömeges műveletek sávja
export function renderSelection({ visibleIds, selectedIds, status }) {
  const selectedCount = selectedIds.size;
  const selectAll = document.querySelector('#select-all');
  const visibleSelectedCount = visibleIds.filter((id) => selectedIds.has(id)).length;

  selectAll.checked = visibleIds.length > 0 && visibleSelectedCount === visibleIds.length;
  selectAll.indeterminate = visibleSelectedCount > 0 && visibleSelectedCount < visibleIds.length;

  document.querySelector('#bulk-count').textContent = `${selectedCount} jelentkezés kijelölve`;
  document.querySelector('#bulk-bar').hidden = selectedCount === 0;

  // A tömeges gomb csak olyan döntést kínál, ami az adott fülön értelmes
  const decisions = DECISIONS_BY_STATUS[status];
  document.querySelector('#bulk-approve').hidden = !decisions.approve;
  document.querySelector('#bulk-reject').hidden = !decisions.reject;
}

export function renderEmptyState({ isEmpty, hasAnyApplication }) {
  const emptyElement = document.querySelector('#applications-empty');
  emptyElement.hidden = !isEmpty;
  emptyElement.textContent = hasAnyApplication
    ? 'Nincs a szűrésnek megfelelő jelentkezés.'
    : 'Még nem érkezett jelentkezés a szakköreidre.';
  document.querySelector('#application-table').hidden = isEmpty;
}
