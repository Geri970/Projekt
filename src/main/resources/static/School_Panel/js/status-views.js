// status-views.js – a kérelem állapotképernyőjének kirajzolása (beérkezett / elutasítva / elfogadva).
// Csak megjelenít, döntést nem hoz. Biztonság: a szerverről jövő szöveget mindig textContent-tel írjuk be.

import { iconUrl } from '../../Shared/js/paths.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { formatDateTime, formatFileSize } from '../../Shared/js/format.js';
import { POSITIONS, SCHOOL_TYPES, labelOf } from './school-labels.js';
import { getSchoolView } from './school-situation.js';
import { createActionButton, setPill, setText } from './view-helpers.js';

// Az idővonal pontjainak ikonja (a "todo" pont üres)
const DOT_ICONS = { done: 'check', active: 'clock', rejected: 'close', todo: null };

// A három állapot leírása. steps: az idővonal lépései (a time a kérelem mezőiből számolódik, lásd buildSteps)
const STATUS_VIEWS = {
  PENDING: {
    tone: 'warning', icon: 'clock', title: 'A kérelmed beérkezett',
    text: 'Köszönjük! Az EduSphere csapata átnézi az iskola adatait és az igazoló dokumentumot. Ez általában 1–2 munkanapot vesz igénybe. Amint döntés születik, értesítést és üzenetet kapsz.',
  },
  REJECTED: {
    tone: 'danger', icon: 'close', title: 'A kérelmet most nem tudtuk elfogadni',
    text: 'Sajnáljuk, a beküldött adatok alapján nem tudtuk jóváhagyni az iskola létrehozását. A hiányosságok pótlása után bármikor új kérelmet adhatsz be.',
  },
  APPROVED: {
    tone: 'success', icon: 'check', title: 'Gratulálunk, az iskolád jóváhagyva!',
    text: 'Tanár rangot kaptál. Mostantól szakköröket hozhatsz létre, kezelheted a jelentkezéseket, és iskoládon belül további felhasználókat is tanárrá tehetsz.',
  },
};

function buildSteps(request) {
  const sent = { state: 'done', title: 'Kérelem beküldve', time: formatDateTime(request.createdAt) };
  const decided = request.decidedAt === null ? '' : formatDateTime(request.decidedAt);

  if (request.statusz === 'REJECTED') {
    return [sent, { state: 'done', title: 'Admin ellenőrzés kész', time: decided }, { state: 'rejected', title: 'Elutasítva', time: decided }];
  }
  if (request.statusz === 'APPROVED') {
    return [sent, { state: 'done', title: 'Admin ellenőrzés kész', time: decided }, { state: 'done', title: 'Jóváhagyva, tanári rang megadva', time: decided }];
  }
  return [
    sent,
    { state: 'active', title: 'Admin ellenőrzés folyamatban', time: 'Adatok és igazolás átnézése' },
    { state: 'todo', title: 'Döntés', time: 'Elfogadás vagy elutasítás' },
  ];
}

function renderTimeline(list, steps) {
  const template = document.querySelector('#timeline-step-template');

  list.replaceChildren(...steps.map((step) => {
    const item = template.content.firstElementChild.cloneNode(true);
    const dot = item.querySelector('[data-dot]');
    const icon = DOT_ICONS[step.state];

    dot.classList.add(`timeline__dot--${step.state}`);
    dot.querySelector('svg').hidden = icon === null;
    if (icon !== null) {
      dot.querySelector('use').setAttribute('href', iconUrl(icon));
    }
    setText(item, '[data-title]', step.title);
    setText(item, '[data-text]', step.time);
    return item;
  }));
}

// A "Beküldött adatok" lista sorai: [felirat, érték]
function buildDataRows(request) {
  const position = labelOf(POSITIONS, request.beosztas).toLowerCase();
  return [
    ['Iskola neve', request.name],
    ['OM azonosító', request.omAzonosito],
    ['Intézménytípus', labelOf(SCHOOL_TYPES, request.intezmenyTipus)],
    ['Cím', request.cim],
    ['Titkárság telefonszáma', request.titkarsagTelefon],
    ['Igazgató', request.igazgatoNev],
    ['Kérelmező', position === '' ? request.kerelmezoNev : `${request.kerelmezoNev} (${position})`],
    ['Igazoló dokumentum', `${request.dokumentumNev} · ${formatFileSize(request.dokumentumMeret)}`],
  ];
}

function renderDataList(list, request) {
  const template = document.querySelector('#data-row-template');

  list.replaceChildren(...buildDataRows(request).map(([label, value]) => {
    const row = template.content.firstElementChild.cloneNode(true);
    setText(row, '[data-label]', label);
    setText(row, '[data-value]', value);
    return row;
  }));
}

// A gombok az állapottól és a felhasználó főoldalától függnek (homeUrl: a belépett felhasználó főoldalának címe)
function buildActions(request, homeUrl) {
  if (request.statusz === 'APPROVED') {
    return [
      { label: 'Belépés a tanári felületre', kind: 'success', href: homeUrl },
      { label: 'Tanár hozzáadása', kind: 'outline', page: 'teacherAddTeacher' },
    ];
  }
  if (request.statusz === 'REJECTED') {
    return [{ label: 'Új kérelem beadása', kind: 'primary', id: 'new-request' }, { label: 'Vissza a főoldalra', kind: 'outline', href: homeUrl }];
  }
  return [{ label: 'Vissza a főoldalra', kind: 'primary', href: homeUrl }, { label: 'Kérelem visszavonása', kind: 'danger', id: 'withdraw' }];
}

// request: egy alapítási kérelem a szervertől; homeUrl: a belépett felhasználó főoldala
export function renderStatus(request, homeUrl) {
  const view = STATUS_VIEWS[request.statusz];
  const tile = document.querySelector('#status-tile');
  const reason = document.querySelector('#status-reason');

  tile.className = `state-tile state-tile--${view.tone}`;
  tile.querySelector('use').setAttribute('href', iconUrl(view.icon));
  setPill(document.querySelector('#status-pill'), getSchoolView(request));
  document.querySelector('#status-title').textContent = view.title;
  document.querySelector('#status-text').textContent = view.text;
  document.querySelector('#status-id').textContent = request.azonosito;

  const showReason = request.statusz === 'REJECTED' && Boolean(request.elutasitasOka);
  reason.hidden = !showReason;
  document.querySelector('#status-reason-text').textContent = showReason ? request.elutasitasOka : '';

  renderTimeline(document.querySelector('#timeline'), buildSteps(request));
  renderDataList(document.querySelector('#data-list'), request);

  const actions = document.querySelector('#status-actions');
  actions.replaceChildren(...buildActions(request, homeUrl).map(createActionButton));
  wirePageLinks(actions);
}
