// profile-views.js – a Profil oldal kártyáinak kirajzolása (összefoglaló, jelvények, iskola-választó).
// A szöveget textContent-tel írjuk be (a szerverről érkező név, bemutatkozás stb. így nem tud HTML-t becsempészni).

import { formatDate } from '../../Shared/js/format.js';
import { createAvatarGlyph, fillPersonAvatar } from '../../Shared/js/person-avatar.js';
import { getRoleView } from '../../Shared/js/user-labels.js';

const SCHOOL_HINT_EMPTY_STUDENT = 'Még nem tartozol iskolához · az osztályod a „Rólam” résznél adható meg';
const SCHOOL_HINT_EMPTY_OTHER = 'Nincs iskola megadva';

export function renderAccount(account) {
  fillPersonAvatar(document.querySelector('#profile-avatar'), account);

  document.querySelector('#profile-name').textContent = account.name;
  document.querySelector('#profile-email').textContent = account.email;
  document.querySelector('#profile-since').textContent = formatDate(account.createdAt);

  const role = getRoleView(account);
  const rolePill = document.querySelector('#profile-role');
  rolePill.className = `status-pill status-pill--${role.modifier}`;
  rolePill.textContent = role.label;

  renderSchoolLine(account);

  const bio = document.querySelector('#profile-bio');
  bio.textContent = account.bio ?? '';
  bio.hidden = !account.bio;
}

// "Iskola neve · osztály" – ha egyik sincs megadva, halvány útmutató szöveg
function renderSchoolLine({ role, schoolName, className }) {
  const line = document.querySelector('#profile-school');
  const parts = [schoolName, className].filter(Boolean);

  line.classList.toggle('is-empty', parts.length === 0);
  line.textContent = parts.length > 0
    ? parts.join(' · ')
    : (role === 'DIAK' ? SCHOOL_HINT_EMPTY_STUDENT : SCHOOL_HINT_EMPTY_OTHER);
}

// stats: [{ label, value }]; a hiányzó (null) érték "–"
export function renderStats(list, stats) {
  const template = document.querySelector('#profile-stat-template');

  list.replaceChildren(...stats.map(({ label, value }) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.querySelector('[data-number]').textContent = value ?? '–';
    item.querySelector('[data-label]').textContent = label;
    return item;
  }));
}

// badges: a profile-badges.js eredménye. A megszerzett jelvény színes és "Megszerezve" feliratú, a többi szürke, számlálóval.
export function renderBadges(list, badges) {
  const template = document.querySelector('#profile-badge-template');

  list.replaceChildren(...badges.map((badge) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.classList.toggle('is-earned', badge.earned);

    const icon = item.querySelector('[data-icon]');
    icon.classList.add(`avatar-color--${badge.color}`);
    icon.append(createAvatarGlyph(badge.glyph));

    item.querySelector('[data-title]').textContent = badge.title;
    item.querySelector('[data-hint]').textContent = badge.hint;

    const progress = item.querySelector('[data-progress]');
    const state = item.querySelector('[data-state]');
    if (badge.earned) {
      progress.hidden = true;
      state.textContent = 'Megszerezve';
      state.classList.add('status-pill', 'status-pill--success');
    } else if (badge.current === null) {
      progress.hidden = true;
      state.textContent = '–';
    } else {
      progress.max = badge.goal;
      progress.value = badge.current;
      progress.setAttribute('aria-label', `${badge.title}: ${badge.current} / ${badge.goal}${badge.unit}`);
      state.textContent = `${badge.current}/${badge.goal}${badge.unit}`;
    }
    return item;
  }));
}

// Az iskola az "Rólam" űrlapban csak olvasható: csatlakozási kérelem vagy jóváhagyott alapítás állítja be.
// Csak a diáknak van értelme a csatlakozás oldalra mutató linknek; a tanárnak a jóváhagyott alapítás adja az iskolát.
export function renderSchoolReadonly({ role, schoolName }) {
  const isStudent = role === 'DIAK';
  const emptyText = isStudent ? 'Még nem tartozol iskolához.' : 'Még nincs iskolád: az alapítás jóváhagyása után jelenik meg.';
  document.querySelector('#school-readonly').textContent = schoolName ?? emptyText;
  document.querySelector('#school-join-link').hidden = !(isStudent && schoolName === null);
}
