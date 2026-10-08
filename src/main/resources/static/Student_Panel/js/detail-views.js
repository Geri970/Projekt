// detail-views.js – a Szakkör részletei oldal kirajzolása. Csak megjelenít, adatot nem tölt és döntést nem hoz.
// Biztonság: a szerverről jövő szöveget mindig textContent-tel írjuk be, a HTML a club-detail.html sablonjaiból jön.

import { iconUrl } from '../../Shared/js/paths.js';
import { getClubVisual, getCategory } from '../../Shared/js/club-visuals.js';
import { getAvailability, configureApplyButton } from './club-card.js';
import { formatDate, formatRating } from '../../Shared/js/format.js';

const MONTH_ABBREVIATIONS = ['JAN', 'FEB', 'MÁR', 'ÁPR', 'MÁJ', 'JÚN', 'JÚL', 'AUG', 'SZEP', 'OKT', 'NOV', 'DEC'];

// Az értékelők avatarjának színe a nevükből adódik, így mindig ugyanaz marad
const AVATAR_COLORS = ['#3fae6a', '#e58a2f', '#3257d0', '#c2410c', '#7c2d92', '#0f766e'];

// Ennyi szabad helynél jelenik meg a "Már csak N szabad hely" figyelmeztetés
const FEW_PLACES_LEFT = 5;

// --- Segédek ---

function setAll(selector, text) {
  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = text;
  });
}

function cloneTemplate(templateId) {
  return document.querySelector(`#${templateId}`).content.firstElementChild.cloneNode(true);
}

function setText(root, selector, text) {
  root.querySelector(selector).textContent = text;
}

function pickAvatarColor(name) {
  const sum = [...name].reduce((total, character) => total + character.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

// --- A teljes oldal ---

export function renderClub(club, ratings, isApplied) {
  renderHero(club);
  renderFacts(club);
  renderCapacity(club);
  renderInfoRows(club);
  renderTeacher(club);
  renderSessions(club.kovetkezoAlkalmak ?? []);
  renderConditions(club.feltetelek ?? []);
  renderReviews(ratings);

  document.querySelectorAll('[data-apply]').forEach((button) => configureApplyButton(button, club, isApplied));
  document.title = `${club.name} – EduSphere`;
}

function renderHero(club) {
  const visual = getClubVisual(club);
  const category = getCategory(club);
  const hero = document.querySelector('#hero');

  hero.style.setProperty('--club-gradient', visual.gradient);
  hero.querySelector('.hero__watermark use').setAttribute('href', iconUrl(visual.icon));

  const ratingText = club.ertekelesekSzama == null
    ? formatRating(club.atlagErtekeles)
    : `${formatRating(club.atlagErtekeles)} (${club.ertekelesekSzama} értékelés)`;

  setAll('[data-club-name]', club.name);
  setAll('[data-club-category]', category.label);
  setAll('[data-club-time]', club.idopont);
  setAll('[data-club-place]', club.helyszin);
  setAll('[data-club-rating]', ratingText);
}

function renderFacts(club) {
  setAll('[data-club-description]', club.leiras ?? '');
  setAll('[data-club-members]', `${club.jelentkezokSzama} diák`);
}

function renderCapacity(club) {
  const availability = getAvailability(club);
  const placesLeft = club.maxLetszam - club.jelentkezokSzama;
  const fill = document.querySelector('#capacity-fill');
  const hint = document.querySelector('#capacity-hint');

  setAll('[data-club-capacity]', `${club.jelentkezokSzama} / ${club.maxLetszam} fő`);
  fill.style.width = `${availability.percent}%`;

  if (availability.level === 'full') {
    hint.textContent = 'A szakkör betelt';
  } else if (placesLeft <= FEW_PLACES_LEFT) {
    hint.textContent = `Már csak ${placesLeft} szabad hely`;
  } else {
    hint.textContent = '';
  }
  hint.hidden = hint.textContent === '';
}

// A Kezdés / Korosztály / Jelentkezés sorok csak akkor látszanak, ha van hozzájuk adat
function renderInfoRows(club) {
  const values = {
    kezdes: club.kezdes ? formatDate(club.kezdes) : null,
    korosztaly: club.korosztaly ?? null,
    jelentkezesMod: club.jelentkezesMod ?? null,
  };

  document.querySelectorAll('#info-rows [data-optional]').forEach((row) => {
    const value = values[row.dataset.optional];
    row.hidden = value === null;
    if (value !== null) {
      row.querySelector('dd').textContent = value;
    }
  });
}

function renderTeacher(club) {
  const teacher = document.querySelector('#teacher');
  teacher.hidden = !club.tanarNev;
  if (club.tanarNev) {
    setAll('[data-teacher-name]', club.tanarNev);
    setAll('[data-teacher-initial]', club.tanarNev.charAt(0).toUpperCase());
  }
}

// --- Listák ---

function renderSessions(sessions) {
  document.querySelector('#sessions-section').hidden = sessions.length === 0;
  document.querySelector('#session-list').replaceChildren(...sessions.map((session) => {
    const item = cloneTemplate('session-template');
    const date = new Date(session.datum);
    setText(item, '[data-session-day]', String(date.getDate()).padStart(2, '0'));
    setText(item, '[data-session-month]', MONTH_ABBREVIATIONS[date.getMonth()]);
    setText(item, '[data-session-topic]', session.tema);
    setText(item, '[data-session-time]', session.idopont);
    return item;
  }));
}

function renderConditions(conditions) {
  document.querySelector('#conditions-section').hidden = conditions.length === 0;
  document.querySelector('#condition-list').replaceChildren(...conditions.map((condition) => {
    const item = document.createElement('li');
    item.textContent = condition;
    return item;
  }));
}

function renderReviews(ratings) {
  const newestFirst = [...ratings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  document.querySelector('#review-empty').hidden = newestFirst.length > 0;
  document.querySelector('#review-list').replaceChildren(...newestFirst.map((rating) => {
    const item = cloneTemplate('review-template');
    const avatar = item.querySelector('[data-review-initial]');
    avatar.textContent = rating.userName.charAt(0).toUpperCase();
    avatar.style.background = pickAvatarColor(rating.userName);

    setText(item, '[data-review-name]', rating.userName);
    setText(item, '[data-review-date]', formatDate(rating.createdAt));
    setText(item, '[data-review-stars]', `${rating.star} csillag`);
    setText(item, '[data-review-text]', rating.opinion ?? '');
    return item;
  }));
}
