// notice-views.js – a hirdetménylista kirajzolása.
// A kártyákat a HTML-ben lévő <template>-ből másoljuk, a szöveget textContent-tel írjuk be
// (a szerverről érkező szöveg így nem tud HTML-t becsempészni).

import { formatDate } from '../../Shared/js/format.js';
import { getTypeView } from './notice-types.js';

const ICON_SPRITE = '../Shared/assets/icons/icons.svg';

export function renderNotices(list, notices) {
  const template = document.querySelector('#notice-template');
  list.replaceChildren(...notices.map((notice) => createCard(template, notice)));
}

function createCard(template, notice) {
  const card = template.content.firstElementChild.cloneNode(true);
  const typeView = getTypeView(notice);

  card.classList.add(`notice--${typeView.modifier}`);
  card.querySelector('[data-icon]').setAttribute('href', `${ICON_SPRITE}#${typeView.icon}`);
  card.querySelector('[data-title]').textContent = notice.title;
  card.querySelector('[data-type]').textContent = typeView.label;
  card.querySelector('[data-content]').textContent = notice.content;
  card.querySelector('[data-date]').textContent = formatDate(notice.createdAt);

  // A gombok az azonosítóval együtt jelzik, melyik hirdetményről van szó (a hozzáférhető nevük is ebből áll)
  card.querySelectorAll('[data-edit], [data-delete]').forEach((button) => {
    button.dataset.noticeId = notice.id;
    button.setAttribute('aria-label', `${button.dataset.verb}: ${notice.title}`);
  });
  return card;
}

// A típus-szűrő gombjain a darabszám
export function renderCounts(counts) {
  document.querySelectorAll('#type-filter [data-type-filter]').forEach((chip) => {
    chip.querySelector('[data-count]').textContent = counts[chip.dataset.typeFilter];
  });
}

export function renderEmptyState({ isEmpty, hasAnyNotice }) {
  const element = document.querySelector('#notices-empty');
  element.hidden = !isEmpty;
  document.querySelector('#notices-empty-text').textContent = hasAnyNotice
    ? 'Nincs a szűrésnek megfelelő hirdetmény.'
    : 'Még nem tettél közzé hirdetményt. Az űrlapon írhatod meg az elsőt.';
}
