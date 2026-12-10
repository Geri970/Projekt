// log-views.js – a napló kirajzolása (a sorok a HTML-ben lévő <template>-ből jönnek, textContent-tel töltve).
// A naplóban a szerverről érkező nevek és indokok mind szövegként kerülnek be, HTML-ként soha.

import { formatDateTime } from '../../Shared/js/format.js';
import { renderRange as renderRangeText } from '../../Shared/js/pagination.js';
import { fillPill } from './admin-labels.js';
import { getActionView } from './log-labels.js';

const EMPTY_VALUE = '–';

export function renderSummary(totalCount) {
  document.querySelector('#log-summary').textContent = `A legutóbbi ${totalCount} bejegyzés · csak olvasható`;
}

export function renderRows(tbody, entries) {
  const template = document.querySelector('#log-row-template');

  tbody.replaceChildren(...entries.map((entry) => {
    const row = template.content.firstElementChild.cloneNode(true);
    const time = row.querySelector('[data-time]');
    time.textContent = formatDateTime(entry.createdAt);
    time.dateTime = entry.createdAt;
    const { label, modifier } = getActionView(entry.action);
    fillPill(row.querySelector('[data-event]'), { label, modifier });
    row.querySelector('[data-actor]').textContent = entry.actorName;
    row.querySelector('[data-target]').textContent = entry.targetName || EMPTY_VALUE;
    row.querySelector('[data-detail]').textContent = entry.detail || EMPTY_VALUE;
    return row;
  }));
}

export function renderEmptyState({ isEmpty, hasAnyEntry }) {
  const empty = document.querySelector('#log-empty');
  empty.hidden = !isEmpty;
  empty.textContent = hasAnyEntry ? 'Nincs a szűrésnek megfelelő bejegyzés.' : 'A napló még üres.';
  document.querySelector('#log-table').hidden = isEmpty;
}

export function renderRange(range) {
  renderRangeText(document.querySelector('#log-range'), range);
}
