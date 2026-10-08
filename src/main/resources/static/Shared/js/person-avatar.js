// person-avatar.js – a személy avatarjának kitöltése (a tanári listák, a keret és a Profil oldal közös része).

import { avatarUrl } from './paths.js';
import { isAvatarColorKey, isAvatarKey } from './avatar-options.js';

const AVATAR_TONE_COUNT = 6;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

// Kezdőbetűs kör: a színe az azonosítótól függ, így ugyanaz a személy mindig ugyanolyan színű
export function fillAvatar(element, name, id) {
  element.textContent = name.charAt(0).toUpperCase();
  element.classList.add(`person-avatar--tone-${id % AVATAR_TONE_COUNT}`);
}

// Egy avatar-kép (<svg><use>) az avatar-sprite-ból
export function createAvatarGlyph(avatarKey) {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('class', 'avatar__glyph');
  svg.setAttribute('aria-hidden', 'true');

  const use = document.createElementNS(SVG_NAMESPACE, 'use');
  use.setAttribute('href', avatarUrl(avatarKey));
  svg.append(use);
  return svg;
}

// A választott avatart és színt mutatja; ami hiányzik, arra a kezdőbetű / az azonosítóból adódó szín az alapértelmezett.
// person: { name, id, avatar, avatarColor } – a kinézetet a kulcsok adják, ismeretlen kulcsot figyelmen kívül hagyunk.
// Többször hívható ugyanarra az elemre (mentés után a régi kinézetet lecseréli).
export function fillPersonAvatar(element, { name, id, avatar, avatarColor }) {
  [...element.classList]
    .filter((className) => className.startsWith('avatar-color--') || className.startsWith('person-avatar--tone-'))
    .forEach((className) => element.classList.remove(className));
  element.replaceChildren();

  if (isAvatarColorKey(avatarColor)) {
    element.classList.add(`avatar-color--${avatarColor}`);
  } else if (element.classList.contains('person-avatar')) {
    element.classList.add(`person-avatar--tone-${id % AVATAR_TONE_COUNT}`);
  }

  if (isAvatarKey(avatar)) {
    element.append(createAvatarGlyph(avatar));
  } else {
    element.append(name.charAt(0).toUpperCase());
  }
}
