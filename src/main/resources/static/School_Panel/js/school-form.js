// school-form.js – az Iskola létrehozása oldal vezérlője: az alapítási kérelem űrlapja és a kérelem állapotképernyője.
// Az űrlap mezői a school-fields.js-ből épülnek (form-views.js), az ellenőrzés a school-validate.js-ben van,
// az állapotképernyőt a status-views.js rajzolja.

import { getHomeUrlForRole, requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import {
  clearFieldError, hideFormError, setFieldError, setSubmitting, showFormError,
} from '../../Shared/js/form-ui.js';
import { ApiError, createSchool, getMyFoundedSchools, getMyMemberships, withdrawSchoolRequest } from './api.js';
import { CONSENT_FIELDS, TEXT_FIELDS } from './school-fields.js';
import { validateSchool } from './school-validate.js';
import { describeSituation, getBlockReason } from './school-situation.js';
import { renderFormSections } from './form-views.js';
import { renderStatus } from './status-views.js';
import { createDocumentPicker } from './document-picker.js';
import { syncRoleWithServer } from './role-sync.js';

// Diák, admin és (alapítás jóváhagyása után) tanár is megnyithatja: a tanár az "elfogadva" képernyőt látja
const user = requireLoggedInUser(['DIAK', 'SUPERADMIN', 'TANAR']);

const page = document.querySelector('#school-page');
const form = document.querySelector('#school-form');
const formError = document.querySelector('#school-form-error');
const submitButton = document.querySelector('#school-submit');
const pageError = document.querySelector('#page-error');
const withdrawDialog = document.querySelector('#withdraw-dialog');

// Beviteli elemek mezőnév szerint: a szöveges mezők (a school-fields.js-ből), a két jelölőnégyzet és a dokumentum
const inputs = renderFormSections(document.querySelector('#form-sections'));
CONSENT_FIELDS.forEach(({ name }) => {
  inputs[name] = form.elements.namedItem(name);
});
const documentPicker = createDocumentPicker({
  input: document.querySelector('#school-document'),
  dropzone: document.querySelector('#dropzone'),
  fileBox: document.querySelector('#document-file'),
  fileName: document.querySelector('#document-file-name'),
  removeButton: document.querySelector('#document-remove'),
  onChange: () => clearFieldError(document.querySelector('#school-document')),
});
inputs.document = document.querySelector('#school-document');

const state = {
  request: null, // a legutóbbi alapítási kérelem (vagy null)
  // Elutasítás után az "Új kérelem beadása" gombbal újra az űrlap látszik
  newRequest: false,
};

async function start() {
  initAppShell({ activeKey: 'createSchool', user });
  wirePageLinks();
  document.querySelector('#school-cancel').href = getHomeUrlForRole(user.role);
  bindEvents();
  // Ha a szerepkör közben megváltozott (az alapítást jóváhagyták), az oldal újratölt, és az "elfogadva" képernyő jelenik meg
  if (await syncRoleWithServer(user, window.location.href)) {
    return;
  }
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');
  try {
    await refreshData();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    page.setAttribute('aria-busy', 'false');
  }
}

async function refreshData() {
  const [memberships, founded] = await Promise.all([getMyMemberships(user.id), getMyFoundedSchools(user.id)]);
  const situation = describeSituation(memberships, founded);

  state.request = situation.latestRequest;
  render(situation);
}

// --- Kirajzolás: pontosan egy nézet látszik (állapotképernyő, ok-üzenet vagy űrlap) ---

// Melyik nézet jár a helyzethez? 'status' | 'block' | 'form'
function pickView(situation) {
  const status = state.request?.statusz;

  if (status === 'PENDING' || status === 'APPROVED') {
    return 'status';
  }
  if (getBlockReason(situation) !== '') {
    return 'block';
  }
  return status === 'REJECTED' && !state.newRequest ? 'status' : 'form';
}

function render(situation) {
  const view = pickView(situation);

  // A tanár csak az "elfogadva" képernyőt látja, más dolga itt nincs
  if (user.role === 'TANAR' && view !== 'status') {
    window.location.replace(getHomeUrlForRole(user.role));
    return;
  }

  document.querySelector('#view-status').hidden = view !== 'status';
  document.querySelector('#view-form').hidden = view !== 'form';
  const notice = document.querySelector('#school-block');
  notice.hidden = view !== 'block';
  notice.textContent = view === 'block' ? getBlockReason(situation) : '';

  if (view === 'status') {
    renderStatus(state.request, getHomeUrlForRole(user.role));
  }
}

// Az állapotváltás után a képernyőolvasó az új állapot címét olvassa fel
function focusStatusTitle() {
  document.querySelector('#status-title').focus();
}

// --- Űrlap ---

// A mezők értékei: szöveg (a szélső szóközök nélkül), a jelölőnégyzeteknél true / false
function readValues() {
  const values = Object.fromEntries(TEXT_FIELDS.map(({ name }) => [name, inputs[name].value.trim()]));
  CONSENT_FIELDS.forEach(({ name }) => {
    values[name] = inputs[name].checked;
  });
  return values;
}

// Minden mezőt újraellenőriz: a hibásnak hibát mutat, az első hibásra teszi a fókuszt
function showFieldErrors(errors) {
  Object.entries(inputs).forEach(([key, input]) => {
    if (key in errors) {
      setFieldError(input, errors[key]);
    } else {
      clearFieldError(input);
    }
  });
  inputs[Object.keys(inputs).find((key) => key in errors)]?.focus();
}

// A szerver mezőhöz kötött hibája a mező alá kerül, a többi az űrlap tetejére
function showServerError(error) {
  if (error instanceof ApiError && error.field in inputs) {
    setFieldError(inputs[error.field], error.message);
    inputs[error.field].focus();
    return;
  }
  showFormError(formError, describeError(error));
}

async function submitForm(event) {
  event.preventDefault();
  hideFormError(formError);

  const values = readValues();
  const file = documentPicker.getFile();
  const errors = validateSchool(values, file);
  showFieldErrors(errors);
  if (Object.keys(errors).length > 0) {
    return;
  }

  setSubmitting(submitButton, true);
  try {
    await createSchool({ founderId: user.id, ...values, document: file });
    resetForm();
    state.newRequest = false;
    await refreshData();
    focusStatusTitle();
  } catch (error) {
    showServerError(error);
    await refreshData().catch(() => {}); // a helyzet közben megváltozhatott (pl. már van függő kérelem)
  } finally {
    setSubmitting(submitButton, false);
  }
}

function resetForm() {
  form.reset();
  documentPicker.clear();
  Object.values(inputs).forEach(clearFieldError);
}

// --- Visszavonás ---

function askForWithdrawConfirmation() {
  document.querySelector('#withdraw-school-name').textContent = state.request.name;
  withdrawDialog.showModal();
}

async function confirmWithdraw() {
  const confirmButton = document.querySelector('#withdraw-confirm');
  const abortButton = document.querySelector('#withdraw-abort');
  confirmButton.disabled = true;
  abortButton.disabled = true;

  try {
    await withdrawSchoolRequest({ schoolId: state.request.id, founderId: user.id });
    await refreshData();
  } catch (error) {
    document.querySelector('#page-error-text').textContent = describeError(error);
    pageError.hidden = false;
  } finally {
    confirmButton.disabled = false;
    abortButton.disabled = false;
    withdrawDialog.close();
  }
}

// --- Eseménykezelők ---

function bindEvents() {
  Object.values(inputs).forEach((input) => {
    input.addEventListener('input', () => {
      clearFieldError(input);
      hideFormError(formError);
    });
    input.addEventListener('change', () => clearFieldError(input)); // a select és a jelölőnégyzet change eseményt küld
  });
  form.addEventListener('submit', submitForm);

  document.querySelector('#status-actions').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button === null) {
      return;
    }
    if (button.dataset.action === 'withdraw') {
      askForWithdrawConfirmation();
    } else {
      state.newRequest = true;
      document.querySelector('#view-status').hidden = true;
      document.querySelector('#view-form').hidden = false;
      inputs.name.focus();
    }
  });

  document.querySelector('#withdraw-confirm').addEventListener('click', confirmWithdraw);
  document.querySelector('#withdraw-abort').addEventListener('click', () => withdrawDialog.close());
  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
}

// --- Indítás (a fájl végén, hogy minden fenti érték már létezzen) ---
if (user !== null) {
  start();
}
