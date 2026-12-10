// dashboard-views.js (Admin_Panel) – az admin Dashboard paneljeinek kirajzolása.
// A listaelemeket a HTML-ben lévő <template>-ekből másoljuk, a szöveget textContent-tel írjuk be.

import { formatTimeAgo } from '../../Shared/js/format.js';
import { pageUrl } from '../../Shared/js/paths.js';
import { fillPill } from './admin-labels.js';

function cloneTemplate(selector) {
  return document.querySelector(selector).content.firstElementChild.cloneNode(true);
}

// A figyelmeztető sáv; üres szövegnél rejtve marad
export function renderTeacherlessBanner(text) {
  document.querySelector('#teacherless-banner').hidden = text === '';
  document.querySelector('#teacherless-text').textContent = text;
}

// Figyelmeztetés, ha az admin saját fiókján nincs bekapcsolva a kétlépcsős bejelentkezés
export function renderTwoFactorBanner(isVisible) {
  document.querySelector('#twofactor-banner').hidden = !isVisible;
}

export function renderPending(list, requests) {
  list.replaceChildren(...requests.map((request) => {
    const item = cloneTemplate('#pending-item-template');
    item.querySelector('[data-link]').href = `${pageUrl('adminRequests')}?id=${request.id}`;
    item.querySelector('[data-name]').textContent = request.name;
    item.querySelector('[data-meta]').textContent = `${request.varos ?? ''} · ${request.kerelmezoNev}`;
    item.querySelector('[data-ago]').textContent = formatTimeAgo(request.createdAt);
    return item;
  }));
}

export function renderWeekChart(list, days) {
  list.replaceChildren(...days.map((day) => {
    const item = cloneTemplate('#week-day-template');
    item.setAttribute('aria-label', `${day.label}: ${day.count} regisztráció`);
    item.querySelector('[data-count]').textContent = day.count;
    item.querySelector('[data-bar]').style.setProperty('--share', day.share);
    item.querySelector('[data-label]').textContent = day.label;
    return item;
  }));
}

export function renderActivity(list, events) {
  list.replaceChildren(...events.map((event) => {
    const item = cloneTemplate('#activity-item-template');
    fillPill(item.querySelector('[data-kind]'), { label: event.kind, modifier: event.modifier });
    item.querySelector('[data-text]').textContent = event.text;
    item.querySelector('[data-ago]').textContent = formatTimeAgo(event.time);
    return item;
  }));
}
