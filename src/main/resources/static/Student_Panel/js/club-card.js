// club-card.js – egy szakkörkártya felépítése. A főoldal és a Szakkörök oldal is ezt használja.
// variant: 'home' (főoldal) vagy 'catalog' (Szakkörök oldal) – a kinézetet a club-card.css adja.
//
// Biztonság: az innerHTML-be csak a lenti fix sablon kerül, a szerverről jövő szöveget
// (név, leírás, helyszín...) textContent-tel írjuk be.

import { iconUrl } from '../../Shared/js/paths.js';
import { getClubVisual, getCategory } from '../../Shared/js/club-visuals.js';
import { formatRating } from '../../Shared/js/format.js';

// Ennyi foglaltság fölött már "Kevés hely" a felirat
const LOW_AVAILABILITY_RATIO = 0.8;

function icon(name, extraClass = '') {
  return `<svg class="icon ${extraClass}" aria-hidden="true"><use href="${iconUrl(name)}"></use></svg>`;
}

const CARD_TEMPLATE = `
  <div class="club-card__media">
    ${icon('book', 'club-card__media-icon')}
    <span class="club-card__tag" data-club-category></span>
    <span class="club-card__state" data-club-state></span>
  </div>
  <div class="club-card__body">
    <div class="club-card__head">
      <span class="club-card__badge">${icon('book')}</span>
      <h3 class="club-card__name" data-club-name></h3>
      <p class="club-card__rating">
        ${icon('star', 'icon--star-filled')}
        <span data-club-rating></span>
        <span class="club-card__rating-count" data-club-rating-count></span>
      </p>
    </div>
    <p class="club-card__description" data-club-description></p>
    <ul class="club-card__meta">
      <li>${icon('clock')}<span data-club-time></span></li>
      <li>${icon('map-pin')}<span data-club-place></span></li>
      <li class="club-card__meta-capacity">${icon('users')}<span data-club-capacity></span></li>
    </ul>
    <div class="club-card__capacity">
      <p class="club-card__capacity-label">
        <span class="club-card__capacity-name">Létszám</span>
        <span class="club-card__capacity-value" data-club-capacity-value></span>
      </p>
      <div class="club-card__bar"><div class="club-card__bar-fill" data-club-bar></div></div>
    </div>
    <div class="club-card__actions">
      <button class="btn btn--small btn--action" type="button" data-apply>Jelentkezem</button>
      <a class="btn btn--small btn--outline club-card__details" data-page-link="studentClubDetail">Részletek</a>
    </div>
  </div>`;

export function buildClubCard(club, { variant, isApplied }) {
  const card = document.createElement('article');
  card.className = `club-card club-card--${variant}`;
  card.innerHTML = CARD_TEMPLATE;

  const visual = getClubVisual(club);
  const category = getCategory(club);
  const availability = getAvailability(club);

  card.style.setProperty('--club-gradient', visual.gradient);
  setIcons(card, visual.icon);

  const tag = card.querySelector('[data-club-category]');
  tag.textContent = category.label;
  tag.classList.add(`club-card__tag--${category.modifier}`);

  setText(card, '[data-club-state]', availability.label);
  setText(card, '[data-club-name]', club.name);
  setText(card, '[data-club-description]', club.leiras ?? '');
  setText(card, '[data-club-time]', club.idopont);
  setText(card, '[data-club-place]', club.helyszin);
  setText(card, '[data-club-capacity]', `${club.jelentkezokSzama} / ${club.maxLetszam} fő`);
  setText(card, '[data-club-capacity-value]', `${club.jelentkezokSzama} / ${club.maxLetszam} fő`);
  setText(card, '[data-club-rating]', formatRating(club.atlagErtekeles));

  const bar = card.querySelector('[data-club-bar]');
  bar.style.width = `${availability.percent}%`;
  if (availability.level !== 'ok') {
    bar.classList.add(`club-card__bar-fill--${availability.level}`);
  }

  const ratingCount = card.querySelector('[data-club-rating-count]');
  if (club.ertekelesekSzama == null) {
    ratingCount.remove();
  } else {
    ratingCount.textContent = `(${club.ertekelesekSzama})`;
  }

  configureApplyButton(card.querySelector('[data-apply]'), club, isApplied);

  // A Részletek link a szakkör azonosítójával nyílik (lásd page-links.js: data-page-query)
  card.querySelector('.club-card__details').dataset.pageQuery = `id=${club.id}`;
  return card;
}

// A foglaltság: felirat, a sáv színe (level) és kitöltöttsége
export function getAvailability(club) {
  const ratio = club.jelentkezokSzama / club.maxLetszam;
  const percent = Math.min(100, Math.round(ratio * 100));

  if (ratio >= 1) {
    return { label: 'Betelt', level: 'full', percent };
  }
  if (ratio >= LOW_AVAILABILITY_RATIO) {
    return { label: 'Kevés hely', level: 'low', percent };
  }
  return { label: 'Van hely', level: 'ok', percent };
}

// A "Jelentkezem" gomb állapota: már jelentkezett / betelt / jelentkezhet
export function configureApplyButton(button, club, isApplied) {
  button.dataset.clubId = club.id;
  button.setAttribute('aria-label', `Jelentkezés: ${club.name}`);

  if (isApplied) {
    button.textContent = 'Jelentkeztél';
    button.disabled = true;
  } else if (getAvailability(club).level === 'full') {
    button.textContent = 'Betelt';
    button.disabled = true;
  }
}

function setText(root, selector, text) {
  root.querySelector(selector).textContent = text;
}

// A két ikon (nagy a képen, kicsi a névnél) a szakkörhöz illő ikonra cserélődik
function setIcons(card, iconName) {
  card.querySelector('.club-card__media-icon use').setAttribute('href', iconUrl(iconName));
  card.querySelector('.club-card__badge use').setAttribute('href', iconUrl(iconName));
}
