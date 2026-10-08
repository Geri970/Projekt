// form-ui.js – az űrlapok megjelenítését kezelő segédfüggvények (hibák mutatása,
// töltés közbeni gomb, jelszó megjelenítése). Üzleti logikát nem tartalmaz,
// így minden űrlapos oldal (regisztráció, belépés, jelszócsere) újra felhasználhatja.

// --- Mezőszintű hiba ---

// A mező alatti szöveg elemét adja vissza (a súgó és a hiba ugyanaz az elem)
function getMessageElement(input) {
  return input.closest('.form-field').querySelector('.field-message__text');
}

// Csak pirosra jelöli a mezőt, az alatta lévő szöveget elrejti.
// Akkor kell, ha az üzenet egy másik mező alatt jelenik meg (pl. "hibás felhasználónév vagy jelszó").
export function markFieldInvalid(input) {
  input.closest('.form-field').classList.add('is-invalid', 'is-message-hidden'); // CSS: piros keret
  input.setAttribute('aria-invalid', 'true'); // képernyőolvasónak: hibás a mező
}

export function setFieldError(input, message) {
  const messageElement = getMessageElement(input);

  // Az eredeti súgószöveget eltesszük, hogy a hiba megszűnésekor vissza tudjuk írni
  if (!('hint' in messageElement.dataset)) {
    messageElement.dataset.hint = messageElement.textContent;
  }

  markFieldInvalid(input);
  input.closest('.form-field').classList.remove('is-message-hidden'); // itt az üzenetet mutatni kell
  messageElement.textContent = message;
}

export function clearFieldError(input) {
  const messageElement = getMessageElement(input);

  input.closest('.form-field').classList.remove('is-invalid', 'is-message-hidden');
  input.removeAttribute('aria-invalid');
  if ('hint' in messageElement.dataset) {
    messageElement.textContent = messageElement.dataset.hint;
  }
}

// --- Az egész űrlapra vonatkozó hiba (a role="alert" miatt a képernyőolvasó felolvassa) ---

export function showFormError(alertElement, message) {
  alertElement.textContent = message;
  alertElement.hidden = false;
}

export function hideFormError(alertElement) {
  alertElement.textContent = '';
  alertElement.hidden = true;
}

// --- Küldés közbeni állapot: a gomb letiltva, hogy ne lehessen duplán elküldeni ---

export function setSubmitting(button, isSubmitting) {
  const label = button.querySelector('.btn__label');

  if (isSubmitting) {
    button.dataset.label = label.textContent; // eredeti felirat elmentése
    label.textContent = button.dataset.loadingText;
  } else if ('label' in button.dataset) {
    label.textContent = button.dataset.label;
  }

  button.disabled = isSubmitting;
  button.setAttribute('aria-busy', String(isSubmitting));
}

// --- Jelszó megjelenítése / elrejtése a szem gombbal ---

export function initPasswordToggle(toggleButton, passwordInput) {
  toggleButton.addEventListener('click', () => {
    const shouldShow = passwordInput.type === 'password';

    passwordInput.type = shouldShow ? 'text' : 'password';
    // A CSS ebből az értékből dönti el, melyik szem ikont mutassa
    toggleButton.setAttribute('aria-pressed', String(shouldShow));
  });
}
