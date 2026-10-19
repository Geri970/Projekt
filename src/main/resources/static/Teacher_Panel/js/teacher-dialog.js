// teacher-dialog.js – a "Tanár hozzáadása" ablak: az iskola diákjai közül kereshető és kinevezhető valaki.
// A kinevezést nem itt hajtjuk végre: a kiválasztott diákot átadjuk (onPick), és az oldal a szokásos megerősítéssel folytatja.

import { fillAvatar } from '../../Shared/js/person-avatar.js';

export function initTeacherDialog({ getStudents, onPick }) {
  const dialog = document.querySelector('#teacher-dialog');
  const search = document.querySelector('#teacher-search');
  const list = document.querySelector('#teacher-candidates');
  const none = document.querySelector('#teacher-none');

  function render() {
    const needle = search.value.trim().toLowerCase();
    const template = document.querySelector('#candidate-template');
    const matches = getStudents().filter(({ name, email }) =>
      needle === '' || name.toLowerCase().includes(needle) || email.toLowerCase().includes(needle));

    list.replaceChildren(...matches.map((student) => {
      const item = template.content.firstElementChild.cloneNode(true);
      fillAvatar(item.querySelector('[data-avatar]'), student.name, student.id);
      item.querySelector('[data-name]').textContent = student.name;
      item.querySelector('[data-email]').textContent = student.email;
      const button = item.querySelector('[data-pick]');
      button.dataset.userId = student.id;
      button.setAttribute('aria-label', `${student.name} kinevezése tanárrá`);
      return item;
    }));
    none.hidden = matches.length > 0;
  }

  search.addEventListener('input', render);
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-pick]');
    if (button !== null) {
      dialog.close();
      onPick(Number(button.dataset.userId));
    }
  });
  document.querySelector('#teacher-close').addEventListener('click', () => dialog.close());

  return {
    open() {
      search.value = '';
      render();
      dialog.showModal();
    },
  };
}
