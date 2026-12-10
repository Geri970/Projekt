// security.js – az admin Biztonság oldal vezérlője: a kétlépcsős bejelentkezés (TOTP) bekapcsolása és kikapcsolása.
// Három állapot váltja egymást: nincs bekapcsolva -> titok megjelenítése + kód megerősítése -> be van kapcsolva.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import {
  ApiError, disableTwoFactor, enableTwoFactor, getTwoFactorStatus, startTwoFactorSetup,
} from './api.js';

const OTPAUTH_PREFIX = 'otpauth://';
const SECRET_GROUP_SIZE = 4;

const user = requireLoggedInUser(['SUPERADMIN']);

const page = document.querySelector('#admin-page');
const pageError = document.querySelector('#page-error');
const feedback = document.querySelector('#security-feedback');
const states = {
  off: document.querySelector('#state-off'),
  setup: document.querySelector('#state-setup'),
  on: document.querySelector('#state-on'),
};
const setupForm = document.querySelector('#setup-form');
const enableForm = document.querySelector('#enable-form');
const disableForm = document.querySelector('#disable-form');

let currentSecret = '';

async function start() {
  initAppShell({ activeKey: 'security', user });
  wirePageLinks();
  bindEvents();
  await loadStatus();
}

async function loadStatus() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  try {
    const { enabled } = await getTwoFactorStatus(user.id);
    showState(enabled ? 'on' : 'off');
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

function showState(name) {
  Object.entries(states).forEach(([key, section]) => {
    section.hidden = key !== name;
  });
}

// --- 1. lépés: a titok kérése ---

async function startSetup(event) {
  event.preventDefault();
  clearErrors(setupForm);

  const password = setupForm.elements.password.value;
  if (password === '') {
    showFieldError(setupForm.elements.password, 'Add meg a jelszavadat');
    return;
  }

  await run(setupForm, async () => {
    const { secret, otpauthUrl } = await startTwoFactorSetup({ userId: user.id, password });
    currentSecret = secret;
    showSecret(secret, otpauthUrl);
    setupForm.reset();
    showState('setup');
    enableForm.elements.code.focus();
  });
}

// A kulcsot 4-es csoportokban mutatjuk (könnyebb beírni); az otpauth hivatkozás csak a várt séma esetén kerül ki
function showSecret(secret, otpauthUrl) {
  const groups = secret.match(new RegExp(`.{1,${SECRET_GROUP_SIZE}}`, 'g')) ?? [secret];
  document.querySelector('#secret-key').textContent = groups.join(' ');

  const link = document.querySelector('#otpauth-link');
  const isImportable = otpauthUrl.startsWith(OTPAUTH_PREFIX);
  link.hidden = !isImportable;
  if (isImportable) {
    link.href = otpauthUrl;
  }
}

async function copySecret() {
  try {
    await navigator.clipboard.writeText(currentSecret);
    showFeedback(feedback, 'A kulcs a vágólapra másolva.', 'success');
  } catch {
    showFeedback(feedback, 'A másolás nem sikerült, jelöld ki és másold ki kézzel a kulcsot.', 'error');
  }
}

// --- 2. lépés: bekapcsolás a kóddal ---

async function enable(event) {
  event.preventDefault();
  clearErrors(enableForm);

  const code = readCode(enableForm);
  if (!isSixDigits(code)) {
    showFieldError(enableForm.elements.code, 'A kód 6 számjegyből áll');
    return;
  }

  await run(enableForm, async () => {
    await enableTwoFactor({ userId: user.id, code });
    enableForm.reset();
    showState('on');
    showFeedback(feedback, 'A kétlépcsős bejelentkezés be van kapcsolva. Legközelebb a jelszó mellé a kód is kell.', 'success');
  });
}

function cancelSetup() {
  currentSecret = '';
  enableForm.reset();
  clearErrors(enableForm);
  showState('off');
}

// --- Kikapcsolás ---

async function disable(event) {
  event.preventDefault();
  clearErrors(disableForm);

  const password = disableForm.elements.password.value;
  const code = readCode(disableForm);
  if (password === '') {
    showFieldError(disableForm.elements.password, 'Add meg a jelszavadat');
    return;
  }
  if (!isSixDigits(code)) {
    showFieldError(disableForm.elements.code, 'A kód 6 számjegyből áll');
    return;
  }

  await run(disableForm, async () => {
    await disableTwoFactor({ userId: user.id, password, code });
    disableForm.reset();
    showState('off');
    showFeedback(feedback, 'A kétlépcsős bejelentkezés ki van kapcsolva.', 'success');
  });
}

// --- Közös segédek ---

function readCode(form) {
  return form.elements.code.value.replace(/\s/g, ''); // a "123 456" alakú beírás is jó
}

function isSixDigits(code) {
  return /^\d{6}$/.test(code);
}

// Egy űrlap műveletének futtatása: közben a gombjai le vannak tiltva; a szerver mezőhibája a mező alatt jelenik meg
async function run(form, action) {
  setFormBusy(form, true);
  try {
    await action();
  } catch (error) {
    const input = error instanceof ApiError ? form.elements[error.field] : undefined;
    if (input !== undefined) {
      showFieldError(input, error.message);
      input.focus();
    } else {
      showFeedback(feedback, describeError(error), 'error');
    }
  } finally {
    setFormBusy(form, false);
  }
}

function setFormBusy(form, isBusy) {
  form.querySelectorAll('button').forEach((button) => {
    button.disabled = isBusy;
  });
}

function showFieldError(input, message) {
  const error = document.querySelector(`#${input.id}-error`);
  error.textContent = message;
  error.hidden = false;
  input.setAttribute('aria-invalid', 'true');
}

function clearErrors(form) {
  form.querySelectorAll('input').forEach((input) => {
    input.removeAttribute('aria-invalid');
    document.querySelector(`#${input.id}-error`).hidden = true;
  });
  feedback.hidden = true;
}

function bindEvents() {
  setupForm.addEventListener('submit', startSetup);
  enableForm.addEventListener('submit', enable);
  disableForm.addEventListener('submit', disable);
  document.querySelector('#setup-cancel').addEventListener('click', cancelSetup);
  document.querySelector('#secret-copy').addEventListener('click', copySecret);
  document.querySelector('#page-error-retry').addEventListener('click', loadStatus);
}

if (user !== null) {
  start();
}
