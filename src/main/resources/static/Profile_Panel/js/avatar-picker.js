// avatar-picker.js – az avatar-választó: kép (előre megadott készlet) és háttérszín, "Netflix-stílusban".
// Natív rádiógombokból áll (billentyűzettel nyilakkal választható, képernyőolvasóval is használható), a megjelenésüket a CSS adja.
// A választó nem ment: a kiválasztott értéket a getSelection() adja, a mentést a profile.js végzi.

import { AVATARS, AVATAR_COLORS, DEFAULT_AVATAR_COLOR, isAvatarColorKey, isAvatarKey } from '../../Shared/js/avatar-options.js';
import { createAvatarGlyph, fillPersonAvatar } from '../../Shared/js/person-avatar.js';

// Egy rádiógomb címkével: a gombot a CSS elrejti, a .avatar-picker__face a látható kör, a név csak képernyőolvasónak szól
function createChoice({ groupName, value, label, faceClasses, fillFace }) {
  const choice = document.createElement('label');
  choice.className = 'avatar-picker__choice';

  const input = document.createElement('input');
  input.type = 'radio';
  input.name = groupName;
  input.value = value;
  input.className = 'avatar-picker__input';

  const face = document.createElement('span');
  face.className = `avatar-picker__face ${faceClasses}`;
  fillFace(face);
  face.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'visually-hidden';
  text.textContent = label;

  choice.append(input, face, text);
  return choice;
}

function checkValue(root, groupName, value) {
  const input = root.querySelector(`input[name="${groupName}"][value="${value}"]`);
  input.checked = true;
}

// root: az .avatar-picker elem, benne [data-preview], [data-avatar-options], [data-color-options]
// Visszaad: { setPerson, getSelection } – a setPerson({ name, id, avatar, avatarColor }) beállítja a kezdőértéket
export function createAvatarPicker(root) {
  const preview = root.querySelector('[data-preview]');
  const avatarOptions = root.querySelector('[data-avatar-options]');
  const colorOptions = root.querySelector('[data-color-options]');
  let person = { name: '?', id: 0 };

  // Az első lehetőség a kezdőbetű (nincs kép), utána a készlet képei
  const initialChoice = { value: '', label: 'Kezdőbetű' };
  avatarOptions.replaceChildren(...[initialChoice, ...AVATARS.map(({ key, label }) => ({ value: key, label }))].map((option) => createChoice({
    groupName: 'avatar',
    value: option.value,
    label: option.label,
    faceClasses: '',
    fillFace: (face) => {
      if (option.value === '') {
        face.dataset.initial = '';
      } else {
        face.append(createAvatarGlyph(option.value));
      }
    },
  })));

  colorOptions.replaceChildren(...AVATAR_COLORS.map(({ key, label }) => createChoice({
    groupName: 'avatarColor',
    value: key,
    label,
    faceClasses: `avatar-color--${key}`,
    fillFace: () => {},
  })));

  function getSelection() {
    return {
      avatar: root.querySelector('input[name="avatar"]:checked')?.value ?? '',
      avatarColor: root.querySelector('input[name="avatarColor"]:checked')?.value ?? DEFAULT_AVATAR_COLOR,
    };
  }

  // Az előnézet és a képek háttere a kiválasztott színt követi (az avatar-color--* osztály az --avatar-bg-t állítja)
  function refresh() {
    const selection = getSelection();
    fillPersonAvatar(preview, { ...person, ...selection });
    avatarOptions.className = `avatar-picker__options avatar-color--${selection.avatarColor}`;
    avatarOptions.querySelector('[data-initial]').textContent = person.name.charAt(0).toUpperCase();
  }

  root.addEventListener('change', refresh);

  return {
    getSelection,
    setPerson(nextPerson) {
      person = nextPerson;
      checkValue(root, 'avatar', isAvatarKey(person.avatar) ? person.avatar : '');
      checkValue(root, 'avatarColor', isAvatarColorKey(person.avatarColor) ? person.avatarColor : DEFAULT_AVATAR_COLOR);
      refresh();
    },
  };
}
