// club-views.js – a tanári szakkörlista kirajzolása.
// A sorokat a HTML-ben lévő <template>-ből másoljuk, a szöveget textContent-tel írjuk be
// (a szerverről érkező nevek így nem tudnak HTML-t becsempészni).

import { getCategory, getClubVisual } from '../../Shared/js/club-visuals.js';
import { iconUrl, pageUrl } from '../../Shared/js/paths.js';

// Ettől a telítettségtől (százalék) a létszámsáv figyelmeztető színű
const NEARLY_FULL_PERCENT = 80;

export function renderSummary(counts) {
  document.querySelector('#clubs-summary').textContent = `${counts.clubs} szakkör és ${counts.sports} sport`;
}

export function renderRows(tbody, clubs) {
  const template = document.querySelector('#club-row-template');
  tbody.replaceChildren(...clubs.map((club) => createRow(template, club)));
}

function createRow(template, club) {
  const row = template.content.firstElementChild.cloneNode(true);
  const visual = getClubVisual(club);
  const category = getCategory(club);

  row.querySelector('[data-icon-box]').style.background = visual.gradient;
  row.querySelector('[data-icon]').setAttribute('href', iconUrl(visual.icon));
  row.querySelector('[data-name]').textContent = club.name;

  const categoryPill = row.querySelector('[data-category]');
  categoryPill.textContent = category.label;
  categoryPill.classList.add(`status-pill--${category.modifier === 'sport' ? 'warning' : 'neutral'}`);

  row.querySelector('[data-time]').textContent = club.idopont;
  row.querySelector('[data-place]').textContent = club.helyszin;
  renderCapacity(row, club);
  renderActions(row, club);

  return row;
}

function renderCapacity(row, club) {
  const percent = Math.round((club.jelentkezokSzama / club.maxLetszam) * 100);

  row.querySelector('[data-capacity-text]').textContent = `${club.jelentkezokSzama} / ${club.maxLetszam} fő`;

  const bar = row.querySelector('[data-capacity-bar]');
  bar.max = club.maxLetszam;
  bar.value = Math.min(club.jelentkezokSzama, club.maxLetszam);
  bar.dataset.level = percent >= NEARLY_FULL_PERCENT ? 'high' : 'normal';
}

// A gomboknak a szakkör neve kell a feliratba (képernyőolvasónak: "Robotika szerkesztése")
function renderActions(row, club) {
  const applicants = row.querySelector('[data-applicants]');
  const edit = row.querySelector('[data-edit]');
  const deleteButton = row.querySelector('[data-delete]');

  setLabel(applicants, `${club.name} jelentkezői`);
  setLabel(edit, `${club.name} szerkesztése`);
  setLabel(deleteButton, `${club.name} törlése`);

  // A linkek célja a paths.js-ből jön; a szakkör azonosítója lekérdezésként megy
  applicants.href = `${pageUrl('teacherApplications')}?club=${club.id}`;
  edit.href = `${pageUrl('teacherClubForm')}?id=${club.id}`;
  deleteButton.dataset.clubId = club.id;
}

function setLabel(element, text) {
  element.setAttribute('aria-label', text);
  element.title = text;
}

export function renderEmptyState({ isEmpty, hasAnyClub }) {
  document.querySelector('#clubs-empty').hidden = !isEmpty;
  document.querySelector('#clubs-empty-text').textContent = hasAnyClub
    ? 'Nincs a szűrésnek megfelelő szakkör.'
    : 'Még nincs szakköröd. Hozd létre az elsőt!';
  document.querySelector('#club-table').hidden = isEmpty;
}
