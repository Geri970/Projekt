// dashboard-views.js – a Dashboard paneljeinek kirajzolása.
// A listaelemeket a HTML-ben lévő <template>-ekből másoljuk, a szöveget textContent-tel írjuk be
// (a szerverről érkező nevek így nem tudnak HTML-t becsempészni).

import { getStatusView } from '../../Shared/js/application-status.js';
import { formatShortDate, formatTimeAgo } from '../../Shared/js/format.js';
import { CHART_COLORS } from './donut-chart.js';
import { fillAvatar } from '../../Shared/js/person-avatar.js';
import { fillRoleAndState } from '../../Shared/js/user-labels.js';

function cloneTemplate(selector) {
  return document.querySelector(selector).content.firstElementChild.cloneNode(true);
}

// --- Csempék ---

// values: { clubs, sports, students, activeApplications }; hiányzó (null) érték esetén "–"
export function renderStats(values) {
  document.querySelectorAll('[data-stat]').forEach((element) => {
    element.textContent = values[element.dataset.stat] ?? '–';
  });
}

// --- Legnépszerűbb szakkörök ---

export function renderPopularClubs(list, clubs) {
  const maxCount = Math.max(1, ...clubs.map(({ jelentkezokSzama }) => jelentkezokSzama));

  list.replaceChildren(...clubs.map((club, index) => {
    const item = cloneTemplate('#popular-item-template');
    item.style.setProperty('--tone', CHART_COLORS[index % CHART_COLORS.length]);
    item.querySelector('[data-rank]').textContent = index + 1;
    item.querySelector('[data-name]').textContent = club.name;
    item.querySelector('[data-count]').textContent = `${club.jelentkezokSzama} jelentkező`;

    const bar = item.querySelector('[data-bar]');
    bar.max = maxCount;
    bar.value = club.jelentkezokSzama;
    return item;
  }));
}

// --- Friss jelentkezések ---

export function renderRecentApplications(list, applications) {
  list.replaceChildren(...applications.map((application) => {
    const item = cloneTemplate('#recent-item-template');
    const statusView = getStatusView(application);

    fillAvatar(item.querySelector('[data-avatar]'), application.userName, application.userId);
    item.querySelector('[data-name]').textContent = application.userName;
    item.querySelector('[data-club]').textContent = application.clubName;
    item.querySelector('[data-ago]').textContent = formatTimeAgo(application.jelentkezesDatum);

    const pill = item.querySelector('[data-status]');
    pill.textContent = statusView.label;
    pill.classList.add(`status-pill--${statusView.modifier}`);
    return item;
  }));
}

// --- Felhasználók ---

export function renderUsers(list, users) {
  list.replaceChildren(...users.map((user) => {
    const item = cloneTemplate('#user-item-template');

    fillAvatar(item.querySelector('[data-avatar]'), user.name, user.id);
    item.querySelector('[data-name]').textContent = user.name;
    item.querySelector('[data-email]').textContent = user.email;
    fillRoleAndState(item, user);
    return item;
  }));
}

// --- Hirdetmények ---

export function renderNotices(list, notices) {
  list.replaceChildren(...notices.map((notice) => {
    const item = cloneTemplate('#notice-item-template');

    item.querySelector('[data-title]').textContent = notice.title;
    item.querySelector('[data-content]').textContent = notice.content;
    item.querySelector('[data-date]').textContent = formatShortDate(notice.createdAt);
    return item;
  }));
}

// --- Üres és hibás állapot egy panelben ---

// state: 'content' (lista látszik), 'empty' (üres üzenet) vagy 'error' (hiba üzenet)
export function setPanelState(panel, state) {
  panel.querySelector('[data-panel-content]').hidden = state !== 'content';
  panel.querySelector('[data-panel-empty]').hidden = state !== 'empty';
  panel.querySelector('[data-panel-error]').hidden = state !== 'error';
}
