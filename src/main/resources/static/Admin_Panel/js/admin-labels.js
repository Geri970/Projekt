// admin-labels.js – az admin felület közös megjelenítései: kérelem- és iskolaállapot, intézménytípus.

import { SCHOOL_TYPES, labelOf } from '../../School_Panel/js/school-labels.js';

const REQUEST_STATES = {
  PENDING: { label: 'Függő', modifier: 'warning' },
  APPROVED: { label: 'Elfogadva', modifier: 'success' },
  REJECTED: { label: 'Elutasítva', modifier: 'danger' },
};

// Pl. { label: 'Függő', modifier: 'warning' }
export function getRequestState(status) {
  return REQUEST_STATES[status] ?? REQUEST_STATES.PENDING;
}

// Egy status-pill elem kitöltése (a pirula alap osztálya a sablonban van)
export function fillPill(element, { label, modifier }) {
  element.textContent = label;
  element.className = `status-pill status-pill--${modifier}`;
}

export function getSchoolTypeLabel(type) {
  return labelOf(SCHOOL_TYPES, type);
}
