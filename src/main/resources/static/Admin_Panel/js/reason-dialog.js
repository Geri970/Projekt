// reason-dialog.js – megerősítő ablak kötelező indokkal (iskola felfüggesztése, tiltás, rangmegvonás).
// Az ablakot a modul építi fel az első használatkor (nincs másolt HTML az oldalakon), a böngésző saját <dialog> elemére:
// Esc-re zár, a fókuszt kezeli. A szerver indokhibája (field = "reason") az indok mező alatt jelenik meg.

import { describeError } from '../../Shared/js/feedback.js';
import { ApiError } from './api.js';

const MAX_REASON_LENGTH = 500;

function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// Visszaadja az { open } objektumot.
// open({ title, text, note, confirmLabel, isDanger, onSubmit }) -> Promise<boolean>: true, ha az indok elment (az onSubmit sikerült), false, ha a felhasználó mégsem
//   onSubmit(reason): a tényleges szerverhívás; hibát dobhat (ApiError), azt az ablak jeleníti meg
export function createReasonDialog() {
  const parts = buildDialog();
  document.body.append(parts.dialog);
  let finish = () => {};

  parts.abort.addEventListener('click', () => parts.dialog.close());
  parts.dialog.addEventListener('close', () => finish(parts.dialog.returnValue === 'done'));
  parts.confirm.addEventListener('click', () => submit(parts));

  return {
    open(options) {
      fillDialog(parts, options);
      parts.onSubmit = options.onSubmit;
      parts.dialog.returnValue = '';
      parts.dialog.showModal();
      parts.textarea.focus();
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
  };
}

function buildDialog() {
  const dialog = createElement('dialog', 'confirm-dialog');
  dialog.setAttribute('aria-labelledby', 'reason-dialog-title');

  const title = createElement('h2', 'confirm-dialog__title');
  title.id = 'reason-dialog-title';
  const text = createElement('p', 'confirm-dialog__text');
  const note = createElement('p', 'confirm-dialog__text confirm-dialog__note');

  const field = createElement('div', 'reason-field');
  const label = createElement('label', 'reason-field__label', 'Indok (kötelező)');
  label.htmlFor = 'reason-dialog-reason';
  const textarea = createElement('textarea', 'reason-field__textarea');
  Object.assign(textarea, { id: 'reason-dialog-reason', rows: 3, maxLength: MAX_REASON_LENGTH });
  const hint = createElement('p', 'reason-field__hint', `A napló rögzíti. Legfeljebb ${MAX_REASON_LENGTH} karakter.`);
  hint.id = 'reason-dialog-hint';
  const fieldError = createElement('p', 'reason-field__error');
  fieldError.id = 'reason-dialog-error';
  fieldError.setAttribute('role', 'alert');
  textarea.setAttribute('aria-describedby', 'reason-dialog-hint reason-dialog-error');
  field.append(label, textarea, hint, fieldError);

  const generalError = createElement('p', 'feedback feedback--error');
  generalError.setAttribute('role', 'alert');

  const actions = createElement('div', 'confirm-dialog__actions');
  const abort = createElement('button', 'btn btn--small btn--outline', 'Mégsem');
  abort.type = 'button';
  const confirm = createElement('button', 'btn btn--small');
  confirm.type = 'button';
  actions.append(abort, confirm);

  dialog.append(title, text, note, field, generalError, actions);
  return { dialog, title, text, note, textarea, fieldError, generalError, abort, confirm, onSubmit: null };
}

function fillDialog(parts, { title, text, note = '', confirmLabel, isDanger = true }) {
  parts.title.textContent = title;
  parts.text.textContent = text;
  parts.note.textContent = note;
  parts.note.hidden = note === '';
  parts.confirm.textContent = confirmLabel;
  parts.confirm.className = `btn btn--small ${isDanger ? 'btn--danger' : 'btn--action'}`;
  parts.textarea.value = '';
  showFieldError(parts, null);
  parts.generalError.hidden = true;
}

async function submit(parts) {
  const reason = parts.textarea.value.trim();
  showFieldError(parts, null);
  parts.generalError.hidden = true;

  if (reason === '') {
    showFieldError(parts, 'Az indokot meg kell adni!');
    parts.textarea.focus();
    return;
  }

  setBusy(parts, true);
  try {
    await parts.onSubmit(reason);
    parts.dialog.close('done');
  } catch (error) {
    if (error instanceof ApiError && error.field === 'reason') {
      showFieldError(parts, error.message);
      parts.textarea.focus();
    } else {
      parts.generalError.textContent = describeError(error);
      parts.generalError.hidden = false;
    }
  } finally {
    setBusy(parts, false);
  }
}

function showFieldError(parts, message) {
  parts.fieldError.hidden = message === null;
  parts.fieldError.textContent = message ?? '';
  parts.textarea.setAttribute('aria-invalid', String(message !== null));
}

// Küldés közben a gombok le vannak tiltva, hogy ne lehessen kétszer elküldeni
function setBusy(parts, isBusy) {
  parts.confirm.disabled = isBusy;
  parts.abort.disabled = isBusy;
  parts.textarea.disabled = isBusy;
}
