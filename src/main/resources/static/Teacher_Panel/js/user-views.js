// user-views.js – a felhasználólista kirajzolása.
// A sorokat a HTML-ben lévő <template>-ből másoljuk, a szöveget textContent-tel írjuk be
// (a szerverről érkező nevek így nem tudnak HTML-t becsempészni).

import { formatDate } from '../../Shared/js/format.js';
import { fillAvatar } from '../../Shared/js/person-avatar.js';
import { fillRoleAndState } from '../../Shared/js/user-labels.js';

export function renderSummary(counts) {
  document.querySelector('#users-summary').textContent =
    `${counts.students} diák · ${counts.teachers} tanár · ${counts.banned} tiltott fiók`;
}

// currentUserId: a bejelentkezett tanár (a saját során nincs művelet)
export function renderRows(tbody, users, currentUserId) {
  const template = document.querySelector('#user-row-template');
  tbody.replaceChildren(...users.map((user) => createRow(template, user, currentUserId)));
}

function createRow(template, user, currentUserId) {
  const row = template.content.firstElementChild.cloneNode(true);

  fillAvatar(row.querySelector('[data-avatar]'), user.name, user.id);
  row.querySelector('[data-name]').textContent = user.name;
  row.querySelector('[data-email]').textContent = user.email;
  row.querySelector('[data-date]').textContent = formatDate(user.createdAt);
  fillRoleAndState(row, user);
  renderActions(row, user, currentUserId);

  return row;
}

// Négy eset: saját sor, admin és az iskola alapítója (nincs művelet, csak megjegyzés), többi felhasználó (gombok)
function renderActions(row, user, currentUserId) {
  const note = row.querySelector('[data-note]');
  const buttons = row.querySelector('[data-buttons]');

  if (user.id === currentUserId || user.role === 'SUPERADMIN' || user.founder) {
    buttons.hidden = true;
    note.hidden = false;
    note.textContent = user.id === currentUserId ? 'Ez a te fiókod' : 'Csak admin módosíthatja';
    return;
  }

  const roleButton = row.querySelector('[data-role-button]');
  const isTeacher = user.role === 'TANAR';
  roleButton.textContent = isTeacher ? 'Diákká tesz' : 'Tanárrá tesz';
  setAction(roleButton, isTeacher ? 'diak' : 'tanar', user, `${user.name}: ${roleButton.textContent.toLowerCase()}`);

  const banButton = row.querySelector('[data-ban-button]');
  const banLabel = user.banned ? `${user.name} tiltásának feloldása` : `${user.name} letiltása`;
  setAction(banButton, user.banned ? 'feloldas' : 'tiltas', user, banLabel);

  setAction(row.querySelector('[data-delete-button]'), 'delete', user, `${user.name} törlése`);
}

// A gomb a műveletet és a felhasználó azonosítóját hordozza; a felirat a képernyőolvasónak szól
function setAction(button, action, user, label) {
  button.dataset.action = action;
  button.dataset.userId = user.id;
  button.setAttribute('aria-label', label);
  button.title = label;
}

export function renderEmptyState({ isEmpty, hasAnyUser }) {
  document.querySelector('#users-empty').hidden = !isEmpty;
  document.querySelector('#users-empty-text').textContent = hasAnyUser
    ? 'Nincs a szűrésnek megfelelő felhasználó.'
    : 'Még nincs felhasználó.';
  document.querySelector('#user-table').hidden = isEmpty;
}

export function renderRange({ page, pageSize, shownCount, totalCount }) {
  const first = shownCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = shownCount === 0 ? 0 : first + shownCount - 1;
  document.querySelector('#users-range').textContent = `${first}–${last} megjelenítve, összesen ${totalCount}`;
}
