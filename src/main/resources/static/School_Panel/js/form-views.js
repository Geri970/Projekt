// form-views.js – az iskola-alapítási űrlap mezőinek felépítése a school-fields.js leírása alapján.
// Csak megjelenít, döntést nem hoz. A feliratok a kódból jönnek, nem a szerverről, de a <template> elemeket így is textContent-tel töltjük.

import { SECTIONS } from './school-fields.js';

const FIELD_ID_PREFIX = 'school-field-';

function buildControl(field) {
  const id = FIELD_ID_PREFIX + field.name;
  const isSelect = field.type === 'select';
  const control = document.createElement(isSelect ? 'select' : 'input');

  control.id = id;
  control.name = field.name;
  control.required = field.required === true;
  control.setAttribute('aria-describedby', `${id}-message`);

  if (isSelect) {
    control.append(new Option(field.placeholder, ''), ...field.options.map(({ value, label }) => new Option(label, value)));
    return control;
  }
  control.type = 'text';
  control.placeholder = field.placeholder;
  if (field.maxLength !== undefined) {
    control.maxLength = field.maxLength;
  }
  if (field.inputMode !== undefined) {
    control.inputMode = field.inputMode;
  }
  control.autocomplete = field.autocomplete ?? 'off';
  return control;
}

function buildField(field) {
  const wrapper = document.querySelector('#form-field-template').content.firstElementChild.cloneNode(true);
  const control = buildControl(field);

  wrapper.classList.toggle('form-field--wide', field.wide === true);
  wrapper.querySelector('label').htmlFor = control.id;
  wrapper.querySelector('[data-label]').textContent = field.label;
  wrapper.querySelector('[data-required]').hidden = field.required !== true;
  wrapper.querySelector('[data-control]').append(control);

  const message = wrapper.querySelector('.field-message');
  message.id = `${control.id}-message`;
  message.querySelector('.field-message__text').textContent = field.hint ?? '';
  message.classList.toggle('field-message--empty', field.hint === undefined);
  return wrapper;
}

// Felépíti az 1-4. szekciót, és visszaadja a beviteli elemeket mezőnév szerint: { name: <input|select>, ... }
export function renderFormSections(container) {
  const template = document.querySelector('#form-section-template');

  container.replaceChildren(...SECTIONS.map((section, index) => {
    const element = template.content.firstElementChild.cloneNode(true);
    element.querySelector('[data-number]').textContent = String(index + 1);
    element.querySelector('[data-title]').textContent = section.title;
    element.querySelector('[data-fields]').replaceChildren(...section.fields.map(buildField));
    return element;
  }));

  return Object.fromEntries(
    SECTIONS.flatMap(({ fields }) => fields).map(({ name }) => [name, container.querySelector(`[name="${name}"]`)]),
  );
}
