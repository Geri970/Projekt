// views.js – a főoldal részeinek kirajzolása. Csak megjelenít, adatot nem tölt és döntést nem hoz.
// Biztonság: a szerverről jövő szöveget mindig textContent-tel írjuk be (soha nem innerHTML-lel),
// a HTML-t a home.html <template> elemei, illetve a club-card.js fix sablonja adja.

import { wirePageLinks } from '../../Shared/js/page-links.js';
import { getStatusView } from '../../Shared/js/application-status.js';
import { buildClubCard } from './club-card.js';
import { formatDate, formatRating } from '../../Shared/js/format.js';

const MAX_APPLICATIONS_SHOWN = 3;

// --- Kis segédek a sablonokhoz ---

function cloneTemplate(templateId) {
  return document.querySelector(`#${templateId}`).content.firstElementChild.cloneNode(true);
}

function setText(root, selector, text) {
  root.querySelector(selector).textContent = text;
}

// --- Banner statisztikák ---

export function renderStats(dashboard) {
  document.querySelectorAll('[data-stat]').forEach((element) => {
    element.textContent = (dashboard[element.dataset.stat] ?? 0).toLocaleString('hu-HU');
  });
}

// --- Hirdetmény ---

export function renderNotice(notice) {
  const section = document.querySelector('#notice');
  section.hidden = notice === null;
  if (notice === null) {
    return;
  }
  setText(section, '[data-notice-title]', notice.title);
  setText(section, '[data-notice-content]', notice.content);
  setText(section, '[data-notice-date]', formatDate(notice.createdAt));
}

// --- Szakkörkártyák ---

// appliedClubIds: azoknak a szakköröknek az azonosítói, amelyekre a diák már jelentkezett
export function renderClubs(clubs, appliedClubIds) {
  const list = document.querySelector('#club-list');
  list.replaceChildren(...clubs.map((club) => buildClubCard(club, { variant: 'home', isApplied: appliedClubIds.has(club.id) })));
  document.querySelector('#club-empty').hidden = clubs.length > 0;
  wirePageLinks(list);
}

// --- Saját jelentkezések (a jobb oldali panel / telefonon a kártyák) ---

// applications: a szerver jelentkezései, clubsById: szakkörök azonosító szerint (a név és az időpont miatt)
export function renderApplications(applications, clubsById) {
  const list = document.querySelector('#application-list');
  const items = [...applications]
    .sort((a, b) => b.jelentkezesDatum.localeCompare(a.jelentkezesDatum)) // a legfrissebb jelentkezések elöl
    .filter((application) => clubsById.has(application.clubId))
    .slice(0, MAX_APPLICATIONS_SHOWN)
    .map((application) => buildApplicationItem(application, clubsById.get(application.clubId)));

  list.replaceChildren(...items);
  document.querySelector('#application-empty').hidden = items.length > 0;
}

function buildApplicationItem(application, club) {
  const item = cloneTemplate('application-item-template');
  const status = getStatusView(application);

  item.classList.add(`status-item--${status.modifier}`);
  setText(item, '[data-application-name]', club.name);
  setText(item, '[data-application-time]', club.idopont.split('–')[0]); // csak a kezdés ideje: "Kedd 15:00"

  const pill = item.querySelector('[data-application-status]');
  pill.textContent = status.label;
  pill.classList.add(`status-pill--${status.modifier}`);
  return item;
}

// --- Népszerű szakkörök ---

export function renderPopular(clubs) {
  const list = document.querySelector('#popular-list');
  list.replaceChildren(...clubs.map((club, index) => {
    const item = cloneTemplate('popular-item-template');
    setText(item, '[data-popular-name]', club.name);
    setText(item, '[data-popular-rating]', formatRating(club.atlagErtekeles));
    setText(item, '[data-popular-members]', `${club.jelentkezokSzama} fő`);
    item.querySelector('[data-popular-rank]').textContent = `${index + 1}.`;
    return item;
  }));
}
