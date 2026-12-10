// request-views.js – az Iskolakérelmek oldal kirajzolása: lista, részletek, ellenőrzőlista.
// Az elemeket a HTML-ben lévő <template>-ekből másoljuk, a szöveget textContent-tel írjuk be
// (a kérelmező által megadott adatok így nem tudnak HTML-t becsempészni).

import { formatDateTime, formatFileSize, formatTimeAgo } from '../../Shared/js/format.js';
import { POSITIONS, labelOf } from '../../School_Panel/js/school-labels.js';
import { fillPill, getRequestState, getSchoolTypeLabel } from './admin-labels.js';

const EMPTY_VALUE = '–';

// A részletek szakaszai: cím és a (felirat, érték) párok. Az érték a kérelemből számolt szöveg.
const DETAIL_SECTIONS = [
  { title: 'Az iskola adatai', fields: [
    ['Név', (request) => request.name],
    ['OM azonosító', (request) => request.omAzonosito],
    ['Intézménytípus', (request) => getSchoolTypeLabel(request.intezmenyTipus)],
    ['Fenntartó', (request) => request.fenntarto],
    ['Weboldal', (request) => request.weboldal],
  ] },
  { title: 'Cím és elérhetőség', fields: [
    ['Cím', (request) => request.cim],
    ['Titkárság telefonszáma', (request) => request.titkarsagTelefon],
    ['Iskola e-mail-címe', (request) => request.iskolaEmail],
  ] },
  { title: 'Vezetés', fields: [
    ['Igazgató', (request) => request.igazgatoNev],
    ['Igazgatóhelyettes', (request) => request.igazgatohelyettesNev],
    ['Igazgató e-mail-címe', (request) => request.igazgatoEmail],
  ] },
  { title: 'Kérelmező', fields: [
    ['Név', (request) => request.kerelmezoNev],
    ['Beosztás', (request) => labelOf(POSITIONS, request.beosztas)],
    ['Telefonszám', (request) => request.kerelmezoTelefon],
    ['E-mail-cím', (request) => request.kerelmezoEmail],
  ] },
];

// A segédlista pontjai: az admin ezeket ellenőrzi a döntés előtt (a bejelölés nem kerül a szerverre)
const CHECKLIST_ITEMS = [
  'Az OM azonosító megegyezik a hivatalos nyilvántartással',
  'Az igazoló dokumentum hiteles, és az igazgató aláírta',
  'A kérelmező valóban az iskola alkalmazottja',
  'Az elérhetőségek (e-mail, telefon) egyeznek az iskola hivatalos adataival',
];

export function renderSummary(requests) {
  const pending = requests.filter(({ statusz }) => statusz === 'PENDING').length;
  document.querySelector('#requests-summary').textContent =
    `${pending} függő kérelem · összesen ${requests.length}`;
}

export function renderStatusTabs(requests, activeStatus) {
  document.querySelectorAll('#status-tabs [data-status]').forEach((chip) => {
    const status = chip.dataset.status;
    chip.setAttribute('aria-pressed', String(status === activeStatus));
    chip.querySelector('[data-count]').textContent =
      `(${requests.filter(({ statusz }) => statusz === status).length})`;
  });
}

// A lista a kiválasztott állapotú kérelmeket mutatja, a legújabb elöl (a szerver már így adja)
export function renderRequestList(requests, selectedId) {
  const list = document.querySelector('#request-items');
  const template = document.querySelector('#request-item-template');
  const empty = document.querySelector('#list-empty');

  empty.hidden = requests.length > 0;
  empty.textContent = 'Nincs ilyen állapotú kérelem.';

  list.replaceChildren(...requests.map((request) => {
    const item = template.content.firstElementChild.cloneNode(true);
    const button = item.querySelector('[data-select]');
    button.dataset.requestId = request.id;
    button.setAttribute('aria-current', String(request.id === selectedId));
    item.querySelector('[data-name]').textContent = request.name;
    item.querySelector('[data-time]').textContent = formatTimeAgo(request.createdAt);
    item.querySelector('[data-meta]').textContent = `${request.varos ?? ''} · ${request.azonosito}`;
    return item;
  }));
}

export function renderDetail(request) {
  document.querySelector('#detail-empty').hidden = request !== null;
  document.querySelector('#detail-content').hidden = request === null;
  if (request === null) {
    return;
  }

  document.querySelector('#detail-title').textContent = request.name;
  document.querySelector('#detail-sub').textContent =
    `${request.azonosito} · beküldve: ${formatDateTime(request.createdAt)}`;
  fillPill(document.querySelector('#detail-state'), getRequestState(request.statusz));

  renderSections(request);
  renderDocument(request);
  renderDecisionArea(request);
}

function renderSections(request) {
  const sectionTemplate = document.querySelector('#detail-section-template');
  const fieldTemplate = document.querySelector('#detail-field-template');

  document.querySelector('#detail-sections').replaceChildren(...DETAIL_SECTIONS.map(({ title, fields }) => {
    const section = sectionTemplate.content.firstElementChild.cloneNode(true);
    section.querySelector('[data-title]').textContent = title;
    section.querySelector('[data-fields]').replaceChildren(...fields.map(([label, getValue]) => {
      const field = fieldTemplate.content.firstElementChild.cloneNode(true);
      field.querySelector('[data-label]').textContent = label;
      field.querySelector('[data-value]').textContent = getValue(request) || EMPTY_VALUE;
      return field;
    }));
    return section;
  }));
}

function renderDocument(request) {
  document.querySelector('[data-doc-name]').textContent = request.dokumentumNev || EMPTY_VALUE;
  document.querySelector('[data-doc-size]').textContent =
    request.dokumentumMeret ? formatFileSize(request.dokumentumMeret) : '';
  document.querySelector('#doc-error').hidden = true;
}

// Függő kérelemnél a döntés és az ellenőrzőlista, elbírálttal az eredmény látszik
function renderDecisionArea(request) {
  const isPending = request.statusz === 'PENDING';
  document.querySelector('#decision').hidden = !isPending;
  document.querySelector('#checklist-section').hidden = !isPending;
  document.querySelector('#decided').hidden = isPending;

  if (isPending) {
    resetDecision();
    renderChecklist();
    return;
  }

  const wasApproved = request.statusz === 'APPROVED';
  const when = request.decidedAt ? ` (${formatDateTime(request.decidedAt)})` : '';
  document.querySelector('#decided-text').textContent = wasApproved
    ? `A kérelmet elfogadtad${when}. A kérelmező az iskola alapító tanára lett.`
    : `A kérelmet elutasítottad${when}.`;

  const reason = document.querySelector('#decided-reason');
  reason.hidden = wasApproved || !request.elutasitasOka;
  reason.textContent = request.elutasitasOka ?? '';
}

function renderChecklist() {
  const template = document.querySelector('#check-item-template');
  document.querySelector('#checklist').replaceChildren(...CHECKLIST_ITEMS.map((text) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.querySelector('[data-text]').textContent = text;
    return item;
  }));
}

function resetDecision() {
  const textarea = document.querySelector('#reject-reason');
  textarea.value = '';
  showReasonError(null);
}

// A hibaüzenet az indok mező alatt jelenik meg; null törli
export function showReasonError(message) {
  const error = document.querySelector('#reject-error');
  const textarea = document.querySelector('#reject-reason');
  error.hidden = message === null;
  error.textContent = message ?? '';
  textarea.setAttribute('aria-invalid', String(message !== null));
}

export function showDocumentError(message) {
  const error = document.querySelector('#doc-error');
  error.hidden = false;
  error.textContent = message;
}
