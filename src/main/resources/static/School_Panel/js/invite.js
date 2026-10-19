// invite.js – a meghívó fogadó oldal vezérlője. A kód az URL-ből (?code=) érkezik, vagy beírja a felhasználó.
// Állapotok: betöltés → (kód bekérése) → meghívó adatai → siker / hiba. Az oldal vendégként is megnyitható,
// a csatlakozáshoz viszont diákként be kell lépni (belépés után a login ide visszahozza).

import { describeError } from '../../Shared/js/feedback.js';
import { getLoggedInUser } from '../../Shared/js/session.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { pageUrl } from '../../Shared/js/paths.js';
import { parseInviteCode, rememberPendingInvite } from '../../Shared/js/invite-link.js';
import { acceptInvite, getInvitePreview } from './api.js';
import { formatDate } from '../../Shared/js/format.js';

const SECTIONS = ['invite-loading', 'code-form', 'invite-error', 'invite-preview', 'invite-done'];

const user = getLoggedInUser();
let currentCode = null;

wirePageLinks();
document.querySelector('#code-form').addEventListener('submit', handleCodeSubmit);
document.querySelector('#invite-accept').addEventListener('click', handleAccept);
document.querySelector('#invite-login').addEventListener('click', handleLogin);

start();

function start() {
  const codeInUrl = new URLSearchParams(window.location.search).get('code');
  if (codeInUrl === null) {
    showSection('code-form');
    document.querySelector('#code-input').focus();
    return;
  }
  loadPreview(codeInUrl);
}

function showSection(id) {
  SECTIONS.forEach((sectionId) => {
    document.getElementById(sectionId).hidden = sectionId !== id;
  });
}

// --- Kód bekérése ---

function handleCodeSubmit(event) {
  event.preventDefault();
  const error = document.querySelector('#code-error');
  const code = parseInviteCode(document.querySelector('#code-input').value);

  if (code === null) {
    error.textContent = 'A kód 12 karakterből áll (pl. K7X9-Q2MA-4RT8). Ellenőrizd, és próbáld újra.';
    error.hidden = false;
    return;
  }
  error.hidden = true;
  loadPreview(code);
}

// --- A meghívó adatai ---

async function loadPreview(rawCode) {
  showSection('invite-loading');
  const code = parseInviteCode(rawCode);

  try {
    if (code === null) {
      throw new Error('invalid');
    }
    renderPreview(await getInvitePreview(code));
    currentCode = code;
    showSection('invite-preview');
  } catch (error) {
    document.querySelector('#invite-error-text').textContent =
      code === null ? 'A meghívó kódja hibás. Kérj új linket attól, aki meghívott.' : describeError(error);
    showSection('invite-error');
  }
}

function renderPreview(invite) {
  document.querySelector('#invite-school').textContent = invite.schoolName;
  document.querySelector('#invite-city').textContent = invite.varos;
  document.querySelector('#invite-teachers').textContent = invite.tanarokSzama;
  document.querySelector('#invite-students').textContent = invite.diakokSzama;
  document.querySelector('#invite-by').textContent =
    `${invite.invitedBy ?? 'Egy tanár'} meghívott az iskolába. A meghívó ${formatDate(invite.expiresAt)}-ig érvényes.`;
  renderActions();
}

// Három eset: vendég (belépés / regisztráció), diák (csatlakozás), más szerepkör (csak tájékoztatás)
function renderActions() {
  const note = document.querySelector('#invite-note');
  const isGuest = user === null;
  const isStudent = user !== null && user.role === 'DIAK';

  document.querySelector('#invite-accept').hidden = !isStudent;
  document.querySelector('#invite-login').hidden = !isGuest;
  document.querySelector('#invite-register').hidden = !isGuest;
  note.hidden = isGuest || isStudent;
  note.textContent = 'Meghívóval csak diák csatlakozhat iskolához. Jelentkezz be diák fiókkal.';
}

// --- Műveletek ---

async function handleAccept() {
  const button = document.querySelector('#invite-accept');
  const error = document.querySelector('#invite-action-error');
  button.disabled = true;
  error.hidden = true;

  try {
    await acceptInvite({ code: currentCode, userId: user.id });
    document.querySelector('#invite-done-text').textContent =
      `Mostantól a(z) ${document.querySelector('#invite-school').textContent} tagja vagy, megnézheted a szakköreit.`;
    showSection('invite-done');
    document.querySelector('#invite-done-title').focus();
  } catch (failure) {
    error.textContent = describeError(failure);
    error.hidden = false;
    button.disabled = false;
  }
}

function handleLogin() {
  rememberPendingInvite(currentCode);
  window.location.assign(pageUrl('login'));
}
