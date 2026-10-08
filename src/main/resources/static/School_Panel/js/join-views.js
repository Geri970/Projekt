// join-views.js – a Csatlakozás iskolához oldal kirajzolása. Csak megjelenít, döntést nem hoz.
// Biztonság: a szerverről jövő szöveget mindig textContent-tel írjuk be, a HTML az oldal <template> eleme.

import { iconUrl } from '../../Shared/js/paths.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { SCHOOL_TYPES, labelOf } from './school-labels.js';
import { getMembershipView, getSchoolView } from './school-situation.js';
import { createActionButton, setPill, setText } from './view-helpers.js';

const TILE_COLOR_COUNT = 6; // az iskola kártyájának színe az azonosítóból adódik (school.css: school-tile--0 ... 5)

// --- Állapotképernyő ---

// Az állapot képernyőjének tartalma. Fontossági sorrend: tag > függő kérelem > alapítási kérelem > elutasított kérelem.
// Üres (null), ha nincs külön állapot, ilyenkor az iskolák listája látszik.
export function pickJoinState({ active, pending, foundingPending, rejected }) {
  if (active !== null) {
    return {
      tone: 'success', icon: 'check', pill: getMembershipView(active), title: active.schoolName,
      text: 'Mostantól látod az iskola szakköreit és sportjait, és jelentkezhetsz rájuk. Az iskola tanárai értesítést kapnak a csatlakozásodról.',
      actions: [{ label: 'Szakkörök böngészése', kind: 'primary', page: 'studentClubs' }, { label: 'Főoldal', kind: 'outline', page: 'studentHome' }],
    };
  }
  if (pending !== null) {
    return {
      tone: 'warning', icon: 'clock', pill: getMembershipView(pending), title: 'A csatlakozási kérelmed függőben van',
      text: `Elküldtük a kérelmedet a(z) ${pending.schoolName} tanárainak. Bármelyik tanár jóváhagyhatja, és értesítést kapsz, amint döntöttek. Addig az iskola szakköreit még nem látod.`,
      boldPart: pending.schoolName,
      actions: [
        { label: 'Főoldal', kind: 'primary', page: 'studentHome' },
        { label: 'Kérelem visszavonása', kind: 'outline', id: 'cancel', membershipId: pending.id },
      ],
    };
  }
  if (foundingPending !== null) {
    return {
      tone: 'warning', icon: 'clock', pill: getSchoolView(foundingPending), title: 'Az iskola-alapítási kérelmed elbírálás alatt van',
      text: `A(z) ${foundingPending.name} létrehozását kérted. Amíg erről nem döntöttek, nem csatlakozhatsz másik iskolához.`,
      actions: [{ label: 'Kérelem megtekintése', kind: 'primary', page: 'schoolForm' }, { label: 'Főoldal', kind: 'outline', page: 'studentHome' }],
    };
  }
  if (rejected !== null) {
    return {
      tone: 'danger', icon: 'close', pill: getMembershipView(rejected), title: 'A csatlakozási kérelmedet elutasították',
      text: `A(z) ${rejected.schoolName} egyik tanára nem hagyta jóvá a kérelmet. Ellenőrizd, hogy a megfelelő iskolát választottad-e, és próbáld újra, vagy kérj meghívó linket az iskola tanárától.`,
      boldPart: rejected.schoolName,
      actions: [{ label: 'Új csatlakozási kérelem', kind: 'primary', id: 'new-request' }, { label: 'Főoldal', kind: 'outline', page: 'studentHome' }],
    };
  }
  return null;
}

// state: a pickJoinState eredménye (nem null)
export function renderJoinState(state) {
  const card = document.querySelector('#join-state');
  const tile = card.querySelector('#join-state-tile');

  tile.className = `state-tile state-tile--${state.tone}`;
  tile.querySelector('use').setAttribute('href', iconUrl(state.icon));
  setPill(card.querySelector('#join-state-pill'), state.pill);
  setText(card, '#join-state-title', state.title);
  renderStateText(card.querySelector('#join-state-text'), state);

  card.querySelector('#join-state-actions').replaceChildren(...state.actions.map((action) => {
    const element = createActionButton(action);
    if (action.membershipId !== undefined) {
      element.dataset.membershipId = action.membershipId;
    }
    return element;
  }));
  wirePageLinks(card);
}

// A szövegben az iskola neve félkövér (a név a szerverről jön, ezért textContent-tel, nem HTML-ként kerül be)
function renderStateText(element, { text, boldPart }) {
  const index = boldPart === undefined ? -1 : text.indexOf(boldPart);
  if (index === -1) {
    element.textContent = text;
    return;
  }
  const bold = document.createElement('strong');
  bold.textContent = boldPart;
  element.replaceChildren(text.slice(0, index), bold, text.slice(index + boldPart.length));
}

// --- Iskolák listája ---

// A szűrőchipek: "Mind" + a leggyakoribb típusok (a Figma-terv szerint)
const FILTER_TYPES = ['GIMNAZIUM', 'TECHNIKUM', 'ALTALANOS_ISKOLA'];

export function renderTypeFilter(container) {
  const chips = [{ value: 'ALL', label: 'Mind' }, ...SCHOOL_TYPES.filter(({ value }) => FILTER_TYPES.includes(value))];

  container.replaceChildren(...chips.map(({ value, label }) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.dataset.type = value;
    chip.textContent = label;
    chip.setAttribute('aria-pressed', String(value === 'ALL'));
    return chip;
  }));
}

export function renderSchoolCards(listElement, schools, { blockedReason, pendingSchoolId }) {
  const template = document.querySelector('#school-card-template');

  listElement.replaceChildren(...schools.map((school) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const button = card.querySelector('[data-join]');
    const typeLabel = labelOf(SCHOOL_TYPES, school.intezmenyTipus);

    card.querySelector('[data-tile]').classList.add(`school-tile--${school.id % TILE_COLOR_COUNT}`);
    setText(card, '[data-name]', school.name);
    setText(card, '[data-city]', typeLabel === '' ? school.varos : `${school.varos} · ${typeLabel}`);
    setText(card, '[data-meta]', `${school.tanarokSzama} tanár · ${school.diakokSzama} diák`);

    button.dataset.schoolId = school.id;
    button.disabled = blockedReason !== '';
    if (school.id === pendingSchoolId) {
      button.textContent = 'Kérelem elküldve';
    }
    button.setAttribute('aria-label', `Csatlakozás: ${school.name}`);
    return card;
  }));
}
