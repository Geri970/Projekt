// school-views.js – az iskolák listájának kirajzolása (a sorok a HTML-ben lévő <template>-ből jönnek, textContent-tel töltve).

import { formatDate } from '../../Shared/js/format.js';
import { fillPill } from './admin-labels.js';
import { renderRange as renderRangeText } from '../../Shared/js/pagination.js';
import { hasNoTeacher, isSuspended } from './school-list.js';

const EMPTY_VALUE = '–';

export function renderSummary(schools) {
  const suspended = schools.filter(isSuspended).length;
  const withoutTeacher = schools.filter(hasNoTeacher).length;
  document.querySelector('#schools-summary').textContent =
    `${schools.length - suspended} aktív iskola · ${withoutTeacher} tanár nélkül · ${suspended} felfüggesztve`;
}

export function renderRows(tbody, schools) {
  const template = document.querySelector('#school-row-template');

  tbody.replaceChildren(...schools.map((school) => {
    const row = template.content.firstElementChild.cloneNode(true);
    row.querySelector('[data-name]').textContent = school.name;
    row.querySelector('[data-om]').textContent = school.omAzonosito ? `OM: ${school.omAzonosito}` : '';
    row.querySelector('[data-city]').textContent = school.varos || EMPTY_VALUE;
    row.querySelector('[data-principal]').textContent = school.igazgatoNev || EMPTY_VALUE;
    row.querySelector('[data-teachers]').textContent = school.tanarokSzama;
    row.querySelector('[data-students]').textContent = school.diakokSzama;
    row.querySelector('[data-date]').textContent = school.decidedAt ? formatDate(school.decidedAt) : EMPTY_VALUE;
    fillPill(row.querySelector('[data-state]'), getStateView(school));
    fillAction(row.querySelector('[data-action]'), school);
    return row;
  }));
}

function getStateView(school) {
  if (isSuspended(school)) {
    return { label: 'Felfüggesztve', modifier: 'danger' };
  }
  return hasNoTeacher(school) ? { label: 'Tanár nélkül', modifier: 'warning' } : { label: 'Aktív', modifier: 'success' };
}

// Az akciógomb: aktív iskolát felfüggeszteni, felfüggesztettet visszaállítani lehet (a kezelő a data-* alapján dönt)
function fillAction(button, school) {
  const suspended = isSuspended(school);
  button.dataset.action = suspended ? 'unsuspend' : 'suspend';
  button.dataset.schoolId = school.id;
  button.textContent = suspended ? 'Visszaállítás' : 'Felfüggesztés';
  button.setAttribute('aria-label', `${suspended ? 'Visszaállítás' : 'Felfüggesztés'}: ${school.name}`);
  button.classList.toggle('btn--outline', suspended);
  button.classList.toggle('btn--danger', !suspended);
}

export function renderEmptyState({ isEmpty, hasAnySchool }) {
  const empty = document.querySelector('#schools-empty');
  empty.hidden = !isEmpty;
  empty.textContent = hasAnySchool ? 'Nincs a szűrésnek megfelelő iskola.' : 'Még nincs jóváhagyott iskola.';
  document.querySelector('#school-table').hidden = isEmpty;
}

export function renderRange(range) {
  renderRangeText(document.querySelector('#schools-range'), range);
}
