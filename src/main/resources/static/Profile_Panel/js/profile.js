// profile.js – a Profil oldal vezérlője (diák és tanár közös): a fiók adatai, az összesítő és a jelvények,
// a "Rólam" rész (avatar, bemutatkozás, osztály; az iskola csak megjelenik), az adatok és a jelszó módosítása.
// A kirajzolást a profile-views.js, az ellenőrzést a profile-validate.js, a számokat és jelvényeket a profile-summary.js végzi.

import { getLoggedInUser, requireLoggedInUser, saveLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import {
  clearFieldError, hideFormError, setFieldError, setSubmitting, showFormError,
} from '../../Shared/js/form-ui.js';
import { ApiError, changePassword, getAccount, updateAbout, updateProfile } from './api.js';
import { BIO_MAX_LENGTH, validateAbout, validatePasswordChange, validateProfile } from './profile-validate.js';
import { loadProfileSummary } from './profile-summary.js';
import { createAvatarPicker } from './avatar-picker.js';
import { renderAccount, renderBadges, renderSchoolReadonly, renderStats } from './profile-views.js';

const user = requireLoggedInUser();

const page = document.querySelector('#profile-page');
const layout = document.querySelector('#profile-layout');
const pageError = document.querySelector('#page-error');
const feedback = document.querySelector('#profile-feedback');

// Az űrlapok: a mezők a szerver mezőneveivel (ezek alapján kerül a hiba a megfelelő mező alá)
const aboutPicker = createAvatarPicker(document.querySelector('#avatar-picker'));
const aboutForm = createFormParts('#about-form', {
  bio: 'bio', className: 'className',
}, '#about-submit', '#about-form-error', () => aboutPicker.getSelection());
const profileForm = createFormParts('#profile-form', {
  username: 'username', email: 'email', currentPassword: 'currentPassword',
}, '#profile-submit', '#profile-form-error');
const passwordForm = createFormParts('#password-form', {
  currentPassword: 'currentPassword', newPassword: 'newPassword', confirmPassword: 'confirmPassword',
}, '#password-submit', '#password-form-error');

// extraValues: a nem beviteli mezős értékek (pl. az avatar-választó kiválasztása), amik az űrlap értékei közé kerülnek
function createFormParts(selector, fieldNames, submitSelector, errorSelector, extraValues = () => ({})) {
  const form = document.querySelector(selector);
  const inputs = Object.fromEntries(Object.entries(fieldNames).map(([key, name]) => [key, form.elements.namedItem(name)]));
  return {
    form, inputs, extraValues, submitButton: document.querySelector(submitSelector), errorElement: document.querySelector(errorSelector),
  };
}

async function start() {
  initAppShell({ activeKey: 'profile', user });
  wirePageLinks();
  document.querySelector('#page-error-retry').addEventListener('click', loadPage);
  bindForm(aboutForm, validateAbout, saveAbout);
  aboutForm.inputs.bio.addEventListener('input', showBioCounter);
  bindForm(profileForm, validateProfile, saveProfile);
  bindForm(passwordForm, validatePasswordChange, savePassword);
  await loadPage();
}

// --- Betöltés ---

async function loadPage() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  const account = await settle(getAccount(user.id));

  if (account.status === 'rejected') {
    document.querySelector('#page-error-text').textContent = describeError(account.reason);
    pageError.hidden = false;
    layout.hidden = true;
  } else {
    // Az összesítő külön töltődik: ha az hibás, a fiók szerkesztése így is működik
    const summary = await settle(loadProfileSummary(account.value));
    showAccount(account.value);
    showSummary(summary.status === 'fulfilled' ? summary.value : { stats: [], badges: [] });
    layout.hidden = false;
  }
  page.setAttribute('aria-busy', 'false');
}

// Egy ígéret eredménye "settled" alakban (hiba esetén sem dob), hogy a hívó egyben kezelhesse
const settle = (promise) => promise.then(
  (value) => ({ status: 'fulfilled', value }),
  (reason) => ({ status: 'rejected', reason }),
);

// A fiók adatainak kiírása a kártyára és az űrlapok mezőibe
function showAccount(account) {
  renderAccount(account);
  showAboutForm(account);
  profileForm.inputs.username.value = account.name;
  profileForm.inputs.email.value = account.email;
}

function showAboutForm(account) {
  aboutPicker.setPerson({ name: account.name, id: account.id, avatar: account.avatar, avatarColor: account.avatarColor });
  aboutForm.inputs.bio.value = account.bio ?? '';
  showBioCounter();
  renderSchoolReadonly(account);
  aboutForm.inputs.className.value = account.className ?? '';
  // Az osztály csak a diákoknál értelmezett
  document.querySelector('#class-field').hidden = account.role !== 'DIAK';
}

function showBioCounter() {
  document.querySelector('#bio-counter').textContent = `${aboutForm.inputs.bio.value.length}/${BIO_MAX_LENGTH}`;
}

function showSummary({ stats, badges }) {
  renderStats(document.querySelector('#profile-stats'), stats);
  renderBadges(document.querySelector('#profile-badges'), badges);
}

// --- Űrlapok ---

// Közös bekötés: ellenőrzés, hibák kiírása, küldés közbeni állapot, szerverhiba kezelése
function bindForm(parts, validate, save) {
  const { form, inputs, extraValues, submitButton, errorElement } = parts;

  Object.values(inputs).forEach((input) => input.addEventListener('input', () => {
    clearFieldError(input);
    hideFormError(errorElement);
  }));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    feedback.hidden = true;
    hideFormError(errorElement);

    const values = {
      ...Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value])),
      ...extraValues(),
    };
    const errors = validate(values);
    showFieldErrors(inputs, errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(submitButton, true);
    try {
      await save(values);
    } catch (error) {
      showServerError(parts, error);
    } finally {
      setSubmitting(submitButton, false);
    }
  });
}

// Minden mezőt újraellenőriz: a hibásnak hibát mutat, az első hibásra teszi a fókuszt
function showFieldErrors(inputs, errors) {
  Object.entries(inputs).forEach(([key, input]) => {
    if (key in errors) {
      setFieldError(input, errors[key]);
    } else {
      clearFieldError(input);
    }
  });
  const firstInvalid = Object.keys(inputs).find((key) => key in errors);
  inputs[firstInvalid]?.focus();
}

// A szerver mezőhöz kötött hibája a mező alá kerül, a többi az űrlap tetejére
function showServerError({ inputs, errorElement }, error) {
  if (error instanceof ApiError && error.field in inputs) {
    setFieldError(inputs[error.field], error.message);
    inputs[error.field].focus();
    return;
  }
  showFormError(errorElement, describeError(error));
}

// A felhasználónév és az avatar a keretben (köszöntés, felső sáv) is megjelenik: a böngészőben tárolt adatot és a keretet is frissítjük
function syncSession(account) {
  saveLoggedInUser({
    id: user.id, username: account.name, role: user.role, avatar: account.avatar, avatarColor: account.avatarColor,
  });
  initAppShell({ activeKey: 'profile', user: getLoggedInUser() });
  wirePageLinks();
}

async function saveAbout({ bio, avatar, avatarColor, className }) {
  const account = await updateAbout({
    userId: user.id,
    bio: bio.trim(),
    avatar,
    avatarColor,
    className: className.trim(),
  });

  syncSession(account);
  showAccount(account);
  showFeedback(feedback, 'A „Rólam” rész mentve.', 'success');
}

async function saveProfile({ username, email, currentPassword }) {
  const account = await updateProfile({ userId: user.id, username: username.trim(), email: email.trim(), currentPassword });

  syncSession(account);
  showAccount(account);
  profileForm.inputs.currentPassword.value = '';
  showFeedback(feedback, 'Az adataid mentve.', 'success');
}

async function savePassword({ currentPassword, newPassword }) {
  await changePassword({ userId: user.id, currentPassword, newPassword });

  passwordForm.form.reset();
  showFeedback(feedback, 'A jelszavad megváltozott.', 'success');
}

if (user !== null) {
  start();
}
