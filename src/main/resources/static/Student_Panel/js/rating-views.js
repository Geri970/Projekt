// rating-views.js – az Értékeléseim oldal kirajzolása. Csak megjelenít, döntést nem hoz.
// Biztonság: a szerverről jövő szöveget mindig textContent-tel írjuk be, a HTML az oldal <template> eleme.

import { iconUrl } from '../../Shared/js/paths.js';
import { formatDate } from '../../Shared/js/format.js';

const MAX_STARS = 5;

function buildStars(starCount) {
  const stars = document.createDocumentFragment();

  for (let position = 1; position <= MAX_STARS; position += 1) {
    const star = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    star.setAttribute('class', `icon rating-card__star${position <= starCount ? ' is-filled' : ''}`);
    star.setAttribute('aria-hidden', 'true');

    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', iconUrl('star'));
    star.append(use);
    stars.append(star);
  }
  return stars;
}

function buildRatingCard(rating) {
  const card = document.querySelector('#rating-card-template').content.firstElementChild.cloneNode(true);

  card.querySelector('[data-name]').textContent = rating.szakkorName;
  card.querySelector('[data-date]').textContent = formatDate(rating.createdAt);
  card.querySelector('[data-stars]').append(buildStars(rating.star));
  card.querySelector('[data-stars-text]').textContent = `${rating.star} csillag az ${MAX_STARS}-ből`;
  card.querySelector('[data-opinion]').textContent = rating.opinion;
  return card;
}

export function renderRatings(listElement, ratings) {
  listElement.replaceChildren(...ratings.map(buildRatingCard));
  document.querySelector('#ratings-empty').hidden = ratings.length > 0;
  document.querySelector('#ratings-count').textContent = ratings.length === 0
    ? 'Itt látod és adhatod le az értékeléseidet.'
    : `${ratings.length} értékelést adtál le`;
}

// A legördülő a még értékelhető szakkörökből épül; ha nincs ilyen, az űrlap helyett magyarázat látszik
export function renderRateableClubs(select, clubs) {
  const options = clubs.map((club) => {
    const option = document.createElement('option');
    option.value = club.id;
    option.textContent = club.name;
    return option;
  });
  select.replaceChildren(select.options[0], ...options); // az első elem a "Válassz szakkört..." felirat

  document.querySelector('#rating-form').hidden = clubs.length === 0;
  document.querySelector('#rating-form-empty').hidden = clubs.length > 0;
}
