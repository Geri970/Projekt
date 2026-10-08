// application-views.js – a Saját jelentkezéseim oldal kirajzolása. Csak megjelenít, döntést nem hoz.
// Biztonság: a szerverről jövő szöveget mindig textContent-tel írjuk be, a HTML az oldal <template> eleme.

import { iconUrl } from '../../Shared/js/paths.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { getStatusView } from '../../Shared/js/application-status.js';
import { getCategory, getClubVisual } from '../../Shared/js/club-visuals.js';
import { formatDate } from '../../Shared/js/format.js';

function setText(root, selector, text) {
  root.querySelector(selector).textContent = text;
}

function buildApplicationCard({ application, club }) {
  const card = document.querySelector('#application-card-template').content.firstElementChild.cloneNode(true);
  const visual = getClubVisual(club);
  const category = getCategory(club);
  const status = getStatusView(application);

  card.style.setProperty('--club-gradient', visual.gradient);
  card.querySelector('.application-card__icon use').setAttribute('href', iconUrl(visual.icon));

  setText(card, '[data-name]', club.name);
  setText(card, '[data-category]', category.label);
  setText(card, '[data-time]', club.idopont);
  setText(card, '[data-place]', club.helyszin);
  setText(card, '[data-date]', `Jelentkeztél: ${formatDate(application.jelentkezesDatum)}`);

  const pill = card.querySelector('[data-status]');
  pill.textContent = status.label;
  pill.classList.add(`status-pill--${status.modifier}`);

  card.querySelector('[data-page-link]').dataset.pageQuery = `id=${club.id}`;

  const cancelButton = card.querySelector('[data-cancel]');
  cancelButton.dataset.applicationId = application.id;
  cancelButton.setAttribute('aria-label', `Jelentkezés visszavonása: ${club.name}`);
  return card;
}

export function renderApplicationCards(listElement, entries) {
  listElement.replaceChildren(...entries.map(buildApplicationCard));
  wirePageLinks(listElement);
}

// totalCount: az összes jelentkezés, shownCount: a szűrés után látszók
export function renderSummary({ totalCount, shownCount }) {
  const text = totalCount === 0
    ? 'Itt látod, hová jelentkeztél.'
    : `${totalCount} jelentkezésed van · itt kezelheted őket`;
  document.querySelector('#applications-count').textContent = text;

  // Két különböző üres állapot: még nincs jelentkezés / a szűrésnek nincs találata
  document.querySelector('#applications-empty').hidden = totalCount > 0;
  document.querySelector('#applications-no-match').hidden = totalCount === 0 || shownCount > 0;
}
