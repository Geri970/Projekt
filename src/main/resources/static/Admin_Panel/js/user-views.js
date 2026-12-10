// user-views.js (Admin_Panel) – a felhasználólista kirajzolása az adminnak: iskola oszlop, tiltás és rangmegvonás.
// A sorokat a HTML-ben lévő <template>-ből másoljuk, a szöveget textContent-tel írjuk be.

import { formatDate } from '../../Shared/js/format.js';
import { renderRange as renderRangeText } from '../../Shared/js/pagination.js';
import { fillAvatar } from '../../Shared/js/person-avatar.js';
import { fillRoleAndState } from '../../Shared/js/user-labels.js';

const NO_SCHOOL = '–';

export function renderSummary(counts) {
  document.querySelector('#users-summary').textContent =
    `${counts.students} diák · ${counts.teachers} tanár · ${counts.admins} admin · ${counts.banned} tiltott fiók`;
}

export function renderRows(tbody, users, currentUserId) {
  const template = document.querySelector('#user-row-template');
  tbody.replaceChildren(...users.map((user) => createRow(template, user, currentUserId)));
}

function createRow(template, user, currentUserId) {
  const row = template.content.firstElementChild.cloneNode(true);

  fillAvatar(row.querySelector('[data-avatar]'), user.name, user.id);
  row.querySelector('[data-name]').textContent = user.name;
  row.querySelector('[data-email]').textContent = user.email;
  row.querySelector('[data-school]').textContent = user.schoolName || NO_SCHOOL;
  row.querySelector('[data-date]').textContent = formatDate(user.createdAt);
  fillRoleAndState(row, user);
  renderActions(row, user, currentUserId);

  return row;
}

// Admin fiókon (a sajátján is) nincs művelet; a többin tiltás / feloldás, tanárnál rangmegvonás is
function renderActions(row, user, currentUserId) {
  const note = row.querySelector('[data-note]');
  const buttons = row.querySelector('[data-buttons]');

  if (user.role === 'SUPERADMIN') {
    buttons.hidden = true;
    note.hidden = false;
    note.textContent = user.id === currentUserId ? 'Ez a te fiókod' : 'Admin fiók';
    return;
  }

  const revokeButton = row.querySelector('[data-revoke-button]');
  revokeButton.hidden = user.role !== 'TANAR';
  setAction(revokeButton, 'diak', user, `${user.name} tanári rangjának megvonása`);

  const banButton = row.querySelector('[data-ban-button]');
  const banLabel = user.banned ? `${user.name} tiltásának feloldása` : `${user.name} letiltása`;
  setAction(banButton, user.banned ? 'feloldas' : 'tiltas', user, banLabel);
}

// A gomb a műveletet és a felhasználó azonosítóját hordozza; a felirat a képernyőolvasónak szól
function setAction(button, action, user, label) {
  button.dataset.action = action;
  button.dataset.userId = user.id;
  button.setAttribute('aria-label', label);
  button.title = label;
}

export function renderEmptyState({ isEmpty, hasAnyUser }) {
  const empty = document.querySelector('#users-empty');
  empty.hidden = !isEmpty;
  empty.textContent = hasAnyUser ? 'Nincs a szűrésnek megfelelő felhasználó.' : 'Még nincs felhasználó.';
  document.querySelector('#user-table').hidden = isEmpty;
}

export function renderRange(range) {
  renderRangeText(document.querySelector('#users-range'), range);
}
