// user-labels.js – a szerepkör és az állapot megjelenítése (a tanári listák és a Profil oldal közös része).

const ROLE_VIEWS = {
  DIAK: { label: 'Diák', modifier: 'role-student' },
  TANAR: { label: 'Tanár', modifier: 'role-teacher' },
  SUPERADMIN: { label: 'Admin', modifier: 'role-admin' },
};

// Az iskola alapítója külön címkét kap (a szerver founder jelzője alapján)
export function getRoleView(user) {
  if (user.founder) {
    return { label: 'Alapító', modifier: 'role-teacher' };
  }
  return ROLE_VIEWS[user.role] ?? ROLE_VIEWS.DIAK;
}

export function getStateView(user) {
  return user.banned
    ? { label: 'Tiltva', modifier: 'danger' }
    : { label: 'Aktív', modifier: 'success' };
}

// Kitölti a szerepkör- és állapotpirulát (a pirula elemek a sablonban data-role / data-state jelölést kapnak)
export function fillRoleAndState(container, user) {
  const role = getRoleView(user);
  const state = getStateView(user);

  const rolePill = container.querySelector('[data-role]');
  rolePill.textContent = role.label;
  rolePill.classList.add(`status-pill--${role.modifier}`);

  const statePill = container.querySelector('[data-state]');
  statePill.textContent = state.label;
  statePill.classList.add(`status-pill--${state.modifier}`);
}
